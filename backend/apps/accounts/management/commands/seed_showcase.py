"""Load (or remove) the showcase dataset for the final demo — Week 10 showcase Phase 4.

Reads backend/data/showcase/ (students.csv, clubs.json, activity.json, images/) and creates the
students, clubs, events and every kind of activity, with dates relative to the moment it runs.

    python manage.py seed_showcase --password ...            load (repeatable, no duplicates)
    python manage.py seed_showcase --fresh --password ...    remove the showcase data, then load it again
    python manage.py seed_showcase --reset                   remove the showcase data only
    python manage.py seed_showcase --remove-legacy           also remove the old [DEMO] data, the two test clubs and
                                                             older test accounts/records that use a showcase student ID
    python manage.py seed_showcase --skip-images ...         load without logos and banners
    python manage.py seed_showcase --dry-run ...             do everything, print the summary, then roll back
    python manage.py seed_showcase --allow-remote ...        required when the database is not on this machine

The password can also come from the SHOWCASE_PASSWORD environment variable (keeps it out of the
shell history). It is never printed. Only the accounts listed in the data files are ever removed.
"""
import csv
import json
import os
from datetime import datetime, time, timedelta
from time import monotonic
from pathlib import Path
from zoneinfo import ZoneInfo

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files import File
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction
from django.db.models import F, Q
from django.utils import timezone

from apps.accounts.models import Interest, StudentProfile, User, ValidStudentRecord
from apps.clubs.models import Club, ClubFollow, ClubMembership
from apps.collaborations.models import CollaborationRequest
from apps.events.models import Event, EventRegistration
from apps.feedback.models import EventRating
from apps.notifications import services as notify
from apps.notifications.models import Notice, Notification
from apps.reports.models import ContentReport

DATA_DIR = Path(settings.BASE_DIR) / "data" / "showcase"
LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
DHAKA = ZoneInfo("Asia/Dhaka")
LEGACY_CLUB_NAMES = ["JnU IT Club", "JnU Research Society"]  # test clubs removed with --remove-legacy (decision D7)
READ_AFTER = timedelta(days=3)  # notifications older than this are marked read


def load_data():
    with open(DATA_DIR / "students.csv", newline="", encoding="utf-8") as f:
        students = list(csv.DictReader(f))
    clubs = json.loads((DATA_DIR / "clubs.json").read_text(encoding="utf-8"))["clubs"]
    activity = json.loads((DATA_DIR / "activity.json").read_text(encoding="utf-8"))
    return students, clubs, activity


class Command(BaseCommand):
    help = "Load (or remove with --reset) the showcase demo dataset from backend/data/showcase/. Repeatable."

    def add_arguments(self, parser):
        parser.add_argument("--password", help="Password for every showcase account (or set SHOWCASE_PASSWORD).")
        parser.add_argument("--reset", action="store_true", help="Remove the showcase data, then stop.")
        parser.add_argument("--fresh", action="store_true", help="Remove the showcase data, then load it again.")
        parser.add_argument("--remove-legacy", action="store_true",
                            help="Also remove the old [DEMO] data, the clubs " + ", ".join(LEGACY_CLUB_NAMES)
                            + ", and older test accounts and student records that use a showcase student ID.")
        parser.add_argument("--skip-images", action="store_true", help="Load without saving logos and banners.")
        parser.add_argument("--dry-run", action="store_true", help="Run everything, print the summary, roll back.")
        parser.add_argument("--allow-remote", action="store_true", help="Required when the database is not local.")

    # ------------------------------------------------------------------ entry point

    def handle(self, *args, **o):
        host = settings.DATABASES["default"]["HOST"]
        if host not in LOCAL_HOSTS and not o["allow_remote"]:
            raise CommandError(f"Database host is '{host}' (not local). Re-run with --allow-remote to confirm.")
        loading = not o["reset"]
        password = o["password"] or os.environ.get("SHOWCASE_PASSWORD")
        if loading:
            if not password:
                raise CommandError("Give the account password with --password or SHOWCASE_PASSWORD.")
            try:
                validate_password(password)
            except ValidationError as e:
                raise CommandError("Password rejected: " + " ".join(e.messages))

        self.skip_images = o["skip_images"]
        if loading and host not in LOCAL_HOSTS and not self.skip_images and not o["dry_run"]:
            backend = settings.STORAGES["default"]["BACKEND"]
            if backend.endswith("FileSystemStorage"):
                raise CommandError(
                    "The database is remote but images would be saved on this computer, so the live site would show "
                    "broken images. Set USE_SUPABASE_STORAGE=True and the SUPABASE_* values, or pass --skip-images.")

        if host not in LOCAL_HOSTS and not connection.in_atomic_block:
            # A long run over a slow link: let a dropped connection fail within about a minute instead of hanging
            connection.close()
            connection.settings_dict.setdefault("OPTIONS", {}).update(
                {"keepalives": 1, "keepalives_idle": 20, "keepalives_interval": 10, "keepalives_count": 3})

        self.students, self.clubs_data, self.activity = load_data()
        self.dry_run = o["dry_run"]
        self.started = monotonic()
        with transaction.atomic():
            if o["remove_legacy"]:
                self.remove_legacy(o["allow_remote"])
            if o["reset"] or o["fresh"]:
                self.reset()
            if loading:
                self.load(password)
            if self.dry_run:
                transaction.set_rollback(True)
                self.stdout.write(self.style.WARNING("Dry run: nothing was saved."))
            else:
                self.step("saving (commit)")
        self.step("done")

    def step(self, text):
        """Progress line with the time since the start, so a long remote run can be followed."""
        self.stdout.write(f"[{monotonic() - self.started:6.1f}s] {text}")
        self.stdout.flush()

    # ------------------------------------------------------------------ removing

    def showcase_emails(self):
        return [s["email"].lower() for s in self.students] + [c["operator_email"].lower() for c in self.clubs_data]

    def reset(self):
        users = User.objects.filter(email__in=self.showcase_emails())
        clubs = Club.objects.filter(operator__in=users)
        counts = self.purge(clubs, users)
        # only records that carry the showcase email; a real record with the same ID is left alone
        for s in self.students:
            ValidStudentRecord.objects.filter(
                student_id=s["student_id"].strip().upper(), email=s["email"].lower()).delete()
        self.stdout.write(self.style.SUCCESS(
            f"Removed showcase data: {counts['clubs']} clubs, {counts['events']} events, {counts['users']} accounts."))

    def remove_legacy(self, allow_remote):
        self.step("removing the old [DEMO] data")
        call_command("seed_demo_events", reset=True, allow_remote=allow_remote, stdout=self.stdout)
        q = Q()
        for name in LEGACY_CLUB_NAMES:
            q |= Q(name__iexact=name)
        clubs = Club.objects.filter(q)
        names = list(clubs.values_list("name", flat=True))
        operators = User.objects.filter(club__in=clubs)
        counts = self.purge(clubs, operators)
        self.stdout.write(self.style.SUCCESS(
            f"Removed legacy clubs {names or '(none found)'}: {counts['events']} events, {counts['users']} operator accounts."))

        # older test accounts and valid-student records that use a showcase student ID with another email
        def mask(email):
            name, _, domain = email.partition("@")
            return f"{name[:3]}…@{domain}"

        wanted = {s["student_id"].strip().upper(): s["email"].lower() for s in self.students}
        removed, old_users = [], []
        for p in StudentProfile.objects.filter(jnu_student_id__in=wanted).select_related("user"):
            if p.user.email != wanted[p.jnu_student_id]:
                removed.append(f"account {mask(p.user.email)} ({p.jnu_student_id})")
                old_users.append(p.user)
        if old_users:
            self.purge([], old_users)
        old_records = [r for r in ValidStudentRecord.objects.filter(student_id__in=wanted)
                       if r.email != wanted[r.student_id]]
        removed += [f"record {mask(r.email)} ({r.student_id})" for r in old_records]
        ValidStudentRecord.objects.filter(pk__in=[r.pk for r in old_records]).delete()
        self.stdout.write(self.style.SUCCESS(
            "Removed older entries using showcase student IDs: " + (", ".join(sorted(removed)) or "none")))

    def purge(self, clubs, users):
        """Delete the clubs and users and every row that points at them (most foreign keys are PROTECT)."""
        clubs, users = list(clubs), list(users)
        profiles = StudentProfile.objects.filter(user__in=users)
        events = Event.objects.filter(club__in=clubs)
        files = ([e.banner for e in events if e.banner] + [c.logo_image for c in clubs if c.logo_image]
                 + [c.cover_image for c in clubs if c.cover_image])

        ContentReport.objects.filter(Q(reporter__in=users) | Q(club__in=clubs) | Q(event__in=events)).delete()
        CollaborationRequest.objects.filter(
            Q(requesting_club__in=clubs) | Q(target_club__in=clubs) | Q(event__in=events)).delete()
        EventRating.objects.filter(Q(event__in=events) | Q(student__in=profiles)).delete()
        EventRegistration.objects.filter(Q(event__in=events) | Q(student__in=profiles)).delete()
        Notice.objects.filter(Q(club__in=clubs) | Q(created_by__in=users)).delete()  # notifications cascade
        n_events = events.count()
        events.delete()
        ClubMembership.objects.filter(
            Q(club__in=clubs) | Q(student__in=profiles) | Q(reviewed_by__in=users)).delete()
        ClubFollow.objects.filter(Q(club__in=clubs) | Q(student__in=profiles)).delete()
        Club.objects.filter(pk__in=[c.pk for c in clubs]).delete()
        User.objects.filter(pk__in=[u.pk for u in users]).delete()  # profiles and notifications cascade

        if not self.dry_run:  # stored files are not transactional: delete them only once the rows are gone
            transaction.on_commit(lambda: [f.storage.delete(f.name) for f in files])
        return {"clubs": len(clubs), "events": n_events, "users": len(users)}

    # ------------------------------------------------------------------ loading

    def load(self, password):
        self.now = timezone.now().replace(second=0, microsecond=0)
        self.today = self.now.astimezone(DHAKA).date()
        interests = {i.name: i for i in Interest.objects.all()}

        def pick_interests(names):
            missing = [n for n in names if n not in interests]
            if missing:
                raise CommandError(f"Unknown interests {missing}; the 13 interests come from the migrations.")
            return [interests[n] for n in names]

        self.step("checking for conflicts")
        self.preflight()
        self.step("students")
        self.profiles = self.load_students(password, pick_interests)
        self.step("clubs, events and images")
        self.load_clubs_and_events(password, pick_interests)
        self.step("activity and notifications")
        self.load_activity()
        self.mark_old_notifications_read()
        self.print_summary()

    def preflight(self):
        """Stop before writing anything if the data would clash with records that are not showcase data."""
        problems = []
        wanted = {s["student_id"].strip().upper(): s["email"].lower() for s in self.students}
        for r in ValidStudentRecord.objects.filter(student_id__in=wanted):
            if r.email != wanted[r.student_id]:
                problems.append(f"student ID {r.student_id} is already on the valid-student list with another email")
        for p in StudentProfile.objects.filter(jnu_student_id__in=wanted).select_related("user"):
            if p.user.email != wanted[p.jnu_student_id]:
                problems.append(f"student ID {p.jnu_student_id} already belongs to another account")
        for email in User.objects.filter(email__in=wanted.values()).exclude(
                role=User.Role.STUDENT).values_list("email", flat=True):
            problems.append(f"{email} exists but is not a student account")
        operators = {c["operator_email"].lower(): c["name"] for c in self.clubs_data}
        for email in User.objects.filter(email__in=operators).exclude(
                role=User.Role.CLUB_OPERATOR).values_list("email", flat=True):
            problems.append(f"{email} exists but is not a club operator account")
        names = {name.lower(): email for email, name in operators.items()}
        for club in Club.objects.select_related("operator"):
            op_email = club.operator.email.lower()
            if club.name.lower() in names and names[club.name.lower()] != op_email:
                problems.append(f"a club named '{club.name}' already exists with another operator")
            if op_email in operators and club.name != operators[op_email]:
                problems.append(f"{op_email} already runs a club with another name")
        if problems:
            raise CommandError("Nothing was changed. Conflicts with existing data:\n  - " + "\n  - ".join(problems))

    def ago(self, days=0, hours=0):
        return self.now - timedelta(days=days, hours=hours)

    def ensure_users(self, specs, role, password):
        """specs: [(email, created_at)]. Returns {email: user}; new users are created in one batch."""
        when = dict(specs)
        users = {u.email: u for u in User.objects.filter(email__in=list(when))}
        new = []
        for email in when:
            if email not in users:
                user = User(email=email, role=role)
                user.set_password(password)  # hashing happens here, not in the database
                users[email] = user
                new.append(user)
        User.objects.bulk_create(new)
        for user in new:  # created_at is auto_now_add, so it is set after the insert
            user.created_at = when[user.email]
        if new:
            User.objects.bulk_update(new, ["created_at"])
        return users

    def set_interests(self, m2m, owners, chosen):
        """Replace the interests of many profiles or clubs with two queries. chosen: {owner_pk: [Interest]}."""
        through = m2m.through
        owner_field = next(f.name for f in through._meta.fields
                           if f.is_relation and f.related_model is m2m.field.model)
        through.objects.filter(**{f"{owner_field}__in": owners}).delete()
        through.objects.bulk_create([through(**{f"{owner_field}_id": pk, "interest_id": i.pk})
                                     for pk, items in chosen.items() for i in items])

    def load_students(self, password, pick_interests):
        ids = {s["student_id"].strip().upper(): s for s in self.students}
        records = {r.student_id: r for r in ValidStudentRecord.objects.filter(student_id__in=ids)}
        new_records, changed = [], []
        for sid, s in ids.items():
            r = records.get(sid)
            if r is None:
                new_records.append(ValidStudentRecord(student_id=sid, full_name=s["full_name"],
                                                      email=s["email"].lower(), is_active=True))
            elif (r.full_name, r.is_active) != (s["full_name"], True):
                r.full_name, r.is_active = s["full_name"], True
                changed.append(r)
        ValidStudentRecord.objects.bulk_create(new_records)
        if changed:
            ValidStudentRecord.objects.bulk_update(changed, ["full_name", "is_active"])

        # only students marked registered get an account; the rest can be registered live
        registered = [(n, s) for n, s in enumerate(self.students) if s["registered"].strip().lower() == "yes"]
        joined = {s["email"].lower(): self.ago(days=110 - 2 * n) for n, s in registered}
        users = self.ensure_users(list(joined.items()), User.Role.STUDENT, password)
        existing = {p.user_id: p for p in StudentProfile.objects.filter(user__in=list(users.values()))}
        new_profiles, profiles, pictured = [], {}, []
        for _, s in registered:
            user = users[s["email"].lower()]
            profile = existing.get(user.pk)
            avatar = (s.get("avatar") or "").strip()
            if profile is None:
                profile = StudentProfile(
                    user=user, jnu_student_id=s["student_id"].strip().upper(), full_name=s["full_name"],
                    department=s["department"], batch=int(s["batch"]), verified_at=joined[user.email],
                    avatar=avatar)
                new_profiles.append(profile)
            elif avatar and not profile.avatar:
                profile.avatar = avatar  # a picture the student chose themselves is never replaced
                pictured.append(profile)
            profiles[s["key"]] = profile
        StudentProfile.objects.bulk_create(new_profiles)
        if pictured:
            StudentProfile.objects.bulk_update(pictured, ["avatar"])
        self.set_interests(StudentProfile.interests, [p.pk for p in profiles.values()], {
            profiles[s["key"]].pk: pick_interests([i for i in s["interests"].split(";") if i.strip()])
            for _, s in registered})
        return profiles

    def event_times(self, spec):
        start = spec["start"]
        if "hours_from_now" in start:
            starts = self.now + timedelta(hours=start["hours_from_now"])
        else:
            hh, mm = (int(x) for x in start["time"].split(":"))
            starts = datetime.combine(self.today + timedelta(days=start["day"]), time(hh, mm), tzinfo=DHAKA)
        return starts, starts + timedelta(hours=spec["duration_hours"])

    def load_clubs_and_events(self, password, pick_interests):
        self.club_objs, self.events = {}, {}
        created_at = {c["operator_email"].lower(): self.ago(days=150 - 6 * n) for n, c in enumerate(self.clubs_data)}
        operators = self.ensure_users(list(created_at.items()), User.Role.CLUB_OPERATOR, password)
        clubs = {c.operator_id: c for c in Club.objects.filter(operator__in=list(operators.values()))}
        for c in self.clubs_data:
            op = operators[c["operator_email"].lower()]
            club = clubs.get(op.pk)
            if club is None:  # one by one: Club.save() builds the slug
                club = Club.objects.create(operator=op, name=c["name"], description=c["description"],
                                           contact_email=c["contact_email"])
                Club.objects.filter(pk=club.pk).update(created_at=created_at[op.email])
            self.club_objs[c["key"]] = club
        self.set_interests(Club.interests, [c.pk for c in self.club_objs.values()],
                           {self.club_objs[c["key"]].pk: pick_interests(c["interests"]) for c in self.clubs_data})

        existing = {(e.club_id, e.title): e for e in Event.objects.filter(club__in=list(self.club_objs.values()))}
        new_events = []
        for c in self.clubs_data:
            club = self.club_objs[c["key"]]
            for e in c["events"]:
                event = existing.get((club.pk, e["title"]))
                if event is None:
                    starts, ends = self.event_times(e)
                    event = Event(club=club, created_by=club.operator, title=e["title"], description=e["description"],
                                  venue=e["venue"], starts_at=starts, ends_at=ends, capacity=e["capacity"],
                                  status=e["status"])
                    new_events.append(event)
                self.events[e["key"]] = event
        Event.objects.bulk_create(new_events)
        for event in new_events:  # announced about two weeks before, and never "in the future"
            event.created_at = min(event.starts_at - timedelta(days=14), self.ago(days=6))
        if new_events:
            Event.objects.bulk_update(new_events, ["created_at"])

        if self.dry_run or self.skip_images:
            return
        for c in self.clubs_data:
            club = self.club_objs[c["key"]]
            if c.get("logo") and not club.logo_image:
                self.save_image(club.logo_image, c["logo"])
            if c.get("cover") and not club.cover_image:
                self.save_image(club.cover_image, c["cover"])
            for e in c["events"]:
                event = self.events[e["key"]]
                if e.get("banner") and not event.banner:
                    self.save_image(event.banner, e["banner"])

    def save_image(self, field, relative_path):
        path = DATA_DIR / "images" / relative_path
        with open(path, "rb") as f:
            field.save(path.name, File(f), save=False)  # through Django storage: local media or Supabase
        type(field.instance).objects.filter(pk=field.instance.pk).update(**{field.field.name: field.name})

    def backdated(self, when, send, **only):
        """Run a notification service and give the notifications it creates the time the action happened.
        `only` narrows the update to this action's rows (e.g. notice=…), so no other notification is touched."""
        before = timezone.now()
        send()
        Notification.objects.filter(created_at__gte=before, **only).update(created_at=min(when, self.now))

    def load_activity(self):
        a = self.activity
        P = self.profiles

        def student(key):
            if key not in P:
                raise CommandError(f"activity.json refers to '{key}', who is not a registered student in students.csv")
            return P[key]

        clubs = list(self.club_objs.values())
        events = list(self.events.values())

        # follows
        have = set(ClubFollow.objects.filter(club__in=clubs).values_list("student_id", "club_id"))
        new = []
        for club_key, keys in a["follows"].items():
            club = self.club_objs[club_key]
            for n, key in enumerate(keys):
                if (student(key).pk, club.pk) not in have:
                    follow = ClubFollow(student=student(key), club=club)
                    follow.when = self.ago(days=95 - (n * 9) % 60)
                    new.append(follow)
        ClubFollow.objects.bulk_create(new)
        for follow in new:
            follow.created_at = follow.when
        if new:
            ClubFollow.objects.bulk_update(new, ["created_at"])

        # memberships, and the notifications the API would have sent for them (same texts as the services)
        have = set(ClubMembership.objects.filter(club__in=clubs).values_list("student_id", "club_id"))
        new, notes = [], []
        T = Notification.Type.MEMBERSHIP_UPDATE
        for club_key, by_status in a["memberships"].items():
            club = self.club_objs[club_key]
            for status, keys in by_status.items():
                for n, key in enumerate(keys):
                    s = student(key)
                    if (s.pk, club.pk) in have:
                        continue
                    pending = status == ClubMembership.Status.PENDING
                    requested = self.ago(days=1 + n % 3) if pending else self.ago(days=90 - (n * 7) % 50)
                    reviewed = None if pending else requested + timedelta(days=1)
                    new.append(ClubMembership(student=s, club=club, status=status, requested_at=requested,
                                              reviewed_at=reviewed, reviewed_by=None if pending else club.operator))
                    if pending:
                        notes.append((Notification(
                            recipient_id=club.operator_id, type=T, title="New membership request",
                            message=f"{s.full_name} ({s.jnu_student_id}) requested to join {club.name}."), requested))
                    elif status in notify.MEMBERSHIP_TEXT:
                        title, text = notify.MEMBERSHIP_TEXT[status]
                        notes.append((Notification(recipient_id=s.user_id, type=T, title=title,
                                                   message=text.format(club=club.name)), reviewed))
        ClubMembership.objects.bulk_create(new)
        Notification.objects.bulk_create([n for n, _ in notes])
        for note, when in notes:
            note.created_at = when
        if notes:
            Notification.objects.bulk_update([n for n, _ in notes], ["created_at"])

        # registrations and attendance
        have = set(EventRegistration.objects.filter(event__in=events).values_list("event_id", "student_id"))
        new = []
        for event_key, regs in a["registrations"].items():
            event = self.events[event_key]
            registered = regs.get("registered", [])
            if event.capacity and len(registered) > event.capacity:
                raise CommandError(f"{event_key}: {len(registered)} registrations exceed the capacity {event.capacity}")
            attended = set(regs.get("attended", []))
            rows = [(k, EventRegistration.Status.REGISTERED) for k in registered] + \
                   [(k, EventRegistration.Status.CANCELLED) for k in regs.get("cancelled", [])]
            for n, (key, status) in enumerate(rows):
                if (event.pk, student(key).pk) in have:
                    continue
                when = event.starts_at - timedelta(days=2 + n % 5) if event.starts_at < self.now \
                    else self.ago(days=n % 5, hours=2)
                new.append(EventRegistration(event=event, student=student(key), status=status,
                                             attended=key in attended, registered_at=max(when, event.created_at)))
        EventRegistration.objects.bulk_create(new)

        # ratings
        have = set(EventRating.objects.filter(event__in=events).values_list("event_id", "student_id"))
        new = []
        for event_key, ratings in a["ratings"].items():
            event = self.events[event_key]
            for n, (key, value) in enumerate(ratings.items()):
                if (event.pk, student(key).pk) not in have:
                    rating = EventRating(event=event, student=student(key), rating=value)
                    rating.when = min(event.ends_at + timedelta(hours=12 + n * 3), self.ago(hours=1))
                    new.append(rating)
        EventRating.objects.bulk_create(new)
        for rating in new:
            rating.created_at = rating.when
        if new:
            EventRating.objects.bulk_update(new, ["created_at"])

        # notices, sent through the real notification service
        for spec in a["notices"]:
            club = self.club_objs[spec["club"]]
            notice, created = Notice.objects.get_or_create(club=club, title=spec["title"], defaults={
                "created_by": club.operator, "body": spec["body"], "audience": spec["audience"],
                "target_department": spec.get("department", "")})
            when = self.ago(days=spec["days_ago"])
            if created:
                # updated_at too, so a seeded notice does not look "Edited" on the operator's Notices page
                Notice.objects.filter(pk=notice.pk).update(created_at=when, updated_at=when)
            self.backdated(when, lambda n=notice: notify.notify_notice(n), notice=notice)  # duplicates are ignored

        for event in events:
            if event.status == Event.Status.PUBLISHED and event.ends_at > self.now:
                self.backdated(event.created_at, lambda e=event: notify.notify_event_published(e),
                               event=event, type=Notification.Type.EVENT_PUBLISHED)
            elif event.status == Event.Status.CANCELLED:
                self.backdated(self.ago(days=1), lambda e=event: notify.notify_event_cancelled(e),
                               event=event, type=Notification.Type.EVENT_CANCELLED)

        S = CollaborationRequest.Status
        C = Notification.Type.COLLABORATION_UPDATE
        for spec in a["collaborations"]:
            when = self.ago(days=spec["days_ago"])
            req, created = CollaborationRequest.objects.get_or_create(
                requesting_club=self.club_objs[spec["from"]], target_club=self.club_objs[spec["to"]], title=spec["title"],
                defaults={"description": spec["description"], "status": spec["status"],
                          "event": self.events[spec["event"]] if spec.get("event") else None,
                          "responded_at": None if spec["status"] == S.PENDING else when + timedelta(days=1)})
            if not created:
                continue
            CollaborationRequest.objects.filter(pk=req.pk).update(created_at=when)
            target, sender = req.target_club.operator_id, req.requesting_club.operator_id
            self.backdated(when, lambda r=req: notify.notify_collaboration_request(r), type=C, recipient_id=target)
            if req.status in (S.ACCEPTED, S.REJECTED):
                self.backdated(req.responded_at, lambda r=req: notify.notify_collaboration_response(r, r.status),
                               type=C, recipient_id=sender)
            elif req.status == S.CANCELLED:
                self.backdated(req.responded_at, lambda r=req: notify.notify_collaboration_cancelled(r),
                               type=C, recipient_id=target)

        for spec in a["reports"]:
            target = {"club": self.club_objs[spec["club"]]} if spec.get("club") else {"event": self.events[spec["event"]]}
            report, created = ContentReport.objects.get_or_create(
                reporter=student(spec["reporter"]).user, **target,
                defaults={"reason": spec["reason"], "details": spec["details"], "status": spec["status"]})
            if created:
                # updated_at is when the team changed the status (My Reports "Updated"); a new report has none
                ContentReport.objects.filter(pk=report.pk).update(
                    created_at=self.ago(days=spec["days_ago"]),
                    updated_at=self.ago(days=spec.get("updated_days_ago", spec["days_ago"])))

    def mark_old_notifications_read(self):
        users = User.objects.filter(email__in=self.showcase_emails())
        Notification.objects.filter(
            recipient__in=users, read_at__isnull=True, created_at__lt=self.now - READ_AFTER
        ).update(read_at=F("created_at") + timedelta(hours=2))

    # ------------------------------------------------------------------ summary

    def print_summary(self):
        users = User.objects.filter(email__in=self.showcase_emails())
        clubs = Club.objects.filter(operator__in=users)
        events = Event.objects.filter(club__in=clubs)
        rows = [
            ("Student records (valid list)", ValidStudentRecord.objects.filter(
                student_id__in=[s["student_id"] for s in self.students]).count()),
            ("Student accounts", users.filter(role=User.Role.STUDENT).count()),
            ("Club operator accounts", users.filter(role=User.Role.CLUB_OPERATOR).count()),
            ("Clubs", clubs.count()),
            ("Events", events.count()),
            ("Follows", ClubFollow.objects.filter(club__in=clubs).count()),
            ("Memberships", ClubMembership.objects.filter(club__in=clubs).count()),
            ("Registrations", EventRegistration.objects.filter(event__in=events).count()),
            ("  of which attended", EventRegistration.objects.filter(event__in=events, attended=True).count()),
            ("Ratings", EventRating.objects.filter(event__in=events).count()),
            ("Notices", Notice.objects.filter(club__in=clubs).count()),
            ("Notifications", Notification.objects.filter(recipient__in=users).count()),
            ("  of which unread", Notification.objects.filter(recipient__in=users, read_at__isnull=True).count()),
            ("Collaborations", CollaborationRequest.objects.filter(requesting_club__in=clubs).count()),
            ("Reports", ContentReport.objects.filter(reporter__in=users).count()),
        ]
        self.stdout.write(self.style.SUCCESS("Showcase data loaded:"))
        for label, count in rows:
            self.stdout.write(f"  {label:<30} {count}")
        self.stdout.write("Logins (all use the password you gave):")
        self.stdout.write("  Operators: " + ", ".join(c["operator_email"] for c in self.clubs_data))
        self.stdout.write("  Students:  " + ", ".join(s["email"] for s in self.students if s["registered"] == "yes"))
        waiting = [s["email"] for s in self.students if s["registered"] != "yes"]
        if waiting:
            self.stdout.write("  Not registered yet (for the live registration): " + ", ".join(waiting))
