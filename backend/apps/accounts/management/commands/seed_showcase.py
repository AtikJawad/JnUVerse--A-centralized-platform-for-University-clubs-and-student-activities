"""Load (or remove) the showcase dataset for the final demo — Week 10 showcase Phase 4.

Reads backend/data/showcase/ (students.csv, clubs.json, activity.json, images/) and creates the
students, clubs, events and every kind of activity, with dates relative to the moment it runs.

    python manage.py seed_showcase --password ...            load (repeatable, no duplicates)
    python manage.py seed_showcase --fresh --password ...    remove the showcase data, then load it again
    python manage.py seed_showcase --reset                   remove the showcase data only
    python manage.py seed_showcase --remove-legacy           also remove the old [DEMO] data and the two test clubs
    python manage.py seed_showcase --dry-run ...             do everything, print the summary, then roll back
    python manage.py seed_showcase --allow-remote ...        required when the database is not on this machine

The password can also come from the SHOWCASE_PASSWORD environment variable (keeps it out of the
shell history). It is never printed. Only the accounts listed in the data files are ever removed.
"""
import csv
import json
import os
from datetime import datetime, time, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files import File
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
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
                            help="Also remove the old [DEMO] data and the clubs " + ", ".join(LEGACY_CLUB_NAMES) + ".")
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

        self.students, self.clubs_data, self.activity = load_data()
        self.dry_run = o["dry_run"]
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

    def purge(self, clubs, users):
        """Delete the clubs and users and every row that points at them (most foreign keys are PROTECT)."""
        clubs, users = list(clubs), list(users)
        profiles = StudentProfile.objects.filter(user__in=users)
        events = Event.objects.filter(club__in=clubs)
        files = [e.banner for e in events if e.banner] + [c.logo_image for c in clubs if c.logo_image]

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

        self.preflight()
        self.profiles = self.load_students(password, pick_interests)
        self.load_clubs_and_events(password, pick_interests)
        self.load_activity()
        self.mark_old_notifications_read()
        self.print_summary()

    def preflight(self):
        """Stop before writing anything if the data would clash with records that are not showcase data."""
        problems = []
        for s in self.students:
            sid, email = s["student_id"].strip().upper(), s["email"].lower()
            record = ValidStudentRecord.objects.filter(student_id=sid).first()
            if record and record.email != email:
                problems.append(f"student ID {sid} is already on the valid-student list with another email")
            if StudentProfile.objects.filter(jnu_student_id=sid).exclude(user__email=email).exists():
                problems.append(f"student ID {sid} already belongs to another account")
            if User.objects.filter(email=email).exclude(role=User.Role.STUDENT).exists():
                problems.append(f"{email} exists but is not a student account")
        for c in self.clubs_data:
            email = c["operator_email"].lower()
            if Club.objects.filter(name__iexact=c["name"]).exclude(operator__email=email).exists():
                problems.append(f"a club named '{c['name']}' already exists with another operator")
            if User.objects.filter(email=email).exclude(role=User.Role.CLUB_OPERATOR).exists():
                problems.append(f"{email} exists but is not a club operator account")
            if Club.objects.filter(operator__email=email).exclude(name=c["name"]).exists():
                problems.append(f"{email} already runs a club with another name")
        if problems:
            raise CommandError("Nothing was changed. Conflicts with existing data:\n  - " + "\n  - ".join(problems))

    def ago(self, days=0, hours=0):
        return self.now - timedelta(days=days, hours=hours)

    def load_students(self, password, pick_interests):
        profiles = {}
        for n, s in enumerate(self.students):
            ValidStudentRecord.objects.update_or_create(
                student_id=s["student_id"].strip().upper(),
                defaults={"full_name": s["full_name"], "email": s["email"].lower(), "is_active": True})
            if s["registered"].strip().lower() != "yes":
                continue  # stays on the valid-student list only, so registration can be shown live
            joined = self.ago(days=110 - 2 * n)
            user, created = User.objects.get_or_create(email=s["email"].lower(), defaults={"role": User.Role.STUDENT})
            if created:
                user.set_password(password)
                user.save()
                User.objects.filter(pk=user.pk).update(created_at=joined)
            profile, _ = StudentProfile.objects.get_or_create(user=user, defaults={
                "jnu_student_id": s["student_id"].strip().upper(), "full_name": s["full_name"],
                "department": s["department"], "batch": int(s["batch"]), "verified_at": joined})
            profile.interests.set(pick_interests([i for i in s["interests"].split(";") if i.strip()]))
            profiles[s["key"]] = profile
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
        for n, c in enumerate(self.clubs_data):
            created_at = self.ago(days=150 - 6 * n)
            op, created = User.objects.get_or_create(
                email=c["operator_email"].lower(), defaults={"role": User.Role.CLUB_OPERATOR})
            if created:
                op.set_password(password)
                op.save()
                User.objects.filter(pk=op.pk).update(created_at=created_at)
            club, created = Club.objects.get_or_create(operator=op, defaults={
                "name": c["name"], "description": c["description"], "contact_email": c["contact_email"]})
            if created:
                Club.objects.filter(pk=club.pk).update(created_at=created_at)
            club.interests.set(pick_interests(c["interests"]))
            if c.get("logo") and not club.logo_image and not self.dry_run:
                self.save_image(club.logo_image, c["logo"])
            self.club_objs[c["key"]] = club

            for e in c["events"]:
                starts, ends = self.event_times(e)
                event, created = Event.objects.get_or_create(club=club, title=e["title"], defaults={
                    "created_by": op, "description": e["description"], "venue": e["venue"],
                    "starts_at": starts, "ends_at": ends, "capacity": e["capacity"], "status": e["status"]})
                if created:  # announced about two weeks before, and never "in the future"
                    Event.objects.filter(pk=event.pk).update(
                        created_at=min(starts - timedelta(days=14), self.ago(days=6)))
                    event.refresh_from_db()
                if e.get("banner") and not event.banner and not self.dry_run:
                    self.save_image(event.banner, e["banner"])
                self.events[e["key"]] = event

    def save_image(self, field, relative_path):
        path = DATA_DIR / "images" / relative_path
        with open(path, "rb") as f:
            field.save(path.name, File(f), save=True)  # through Django storage: local media or Supabase

    def backdated(self, when, send):
        """Run a notification service and give the notifications it creates the time the action happened."""
        before = timezone.now()
        send()
        Notification.objects.filter(created_at__gte=before).update(created_at=min(when, self.now))

    def load_activity(self):
        a = self.activity
        P = self.profiles

        def student(key):
            if key not in P:
                raise CommandError(f"activity.json refers to '{key}', who is not a registered student in students.csv")
            return P[key]

        for club_key, keys in a["follows"].items():
            for n, key in enumerate(keys):
                follow, created = ClubFollow.objects.get_or_create(student=student(key), club=self.club_objs[club_key])
                if created:
                    ClubFollow.objects.filter(pk=follow.pk).update(created_at=self.ago(days=95 - (n * 9) % 60))

        decisions = {"approved": "approved", "rejected": "rejected", "removed": "removed"}
        for club_key, by_status in a["memberships"].items():
            club = self.club_objs[club_key]
            for status, keys in by_status.items():
                for n, key in enumerate(keys):
                    pending = status == ClubMembership.Status.PENDING
                    requested = self.ago(days=1 + n % 3) if pending else self.ago(days=90 - (n * 7) % 50)
                    reviewed = None if pending else requested + timedelta(days=1)
                    m, created = ClubMembership.objects.get_or_create(student=student(key), club=club, defaults={
                        "status": status, "requested_at": requested,
                        "reviewed_at": reviewed, "reviewed_by": None if pending else club.operator})
                    if not created:
                        continue  # notifications only the first time, so a re-run adds nothing
                    if pending:
                        self.backdated(requested, lambda m=m: notify.notify_membership_request(m))
                    elif status in decisions:
                        self.backdated(reviewed, lambda m=m, s=status: notify.notify_membership_decision(m, decisions[s]))

        for event_key, regs in a["registrations"].items():
            event = self.events[event_key]
            registered = regs.get("registered", [])
            if event.capacity and len(registered) > event.capacity:
                raise CommandError(f"{event_key}: {len(registered)} registrations exceed the capacity {event.capacity}")
            attended = set(regs.get("attended", []))
            rows = [(k, EventRegistration.Status.REGISTERED) for k in registered] + \
                   [(k, EventRegistration.Status.CANCELLED) for k in regs.get("cancelled", [])]
            for n, (key, status) in enumerate(rows):
                when = event.starts_at - timedelta(days=2 + n % 5) if event.starts_at < self.now \
                    else self.ago(days=n % 5, hours=2)
                EventRegistration.objects.get_or_create(event=event, student=student(key), defaults={
                    "status": status, "attended": key in attended, "registered_at": max(when, event.created_at)})

        for event_key, ratings in a["ratings"].items():
            event = self.events[event_key]
            for n, (key, value) in enumerate(ratings.items()):
                rating, created = EventRating.objects.get_or_create(
                    event=event, student=student(key), defaults={"rating": value})
                if created:
                    EventRating.objects.filter(pk=rating.pk).update(
                        created_at=min(event.ends_at + timedelta(hours=12 + n * 3), self.ago(hours=1)))

        for spec in a["notices"]:
            club = self.club_objs[spec["club"]]
            notice, created = Notice.objects.get_or_create(club=club, title=spec["title"], defaults={
                "created_by": club.operator, "body": spec["body"], "audience": spec["audience"],
                "target_department": spec.get("department", "")})
            when = self.ago(days=spec["days_ago"])
            if created:
                Notice.objects.filter(pk=notice.pk).update(created_at=when)
            self.backdated(when, lambda n=notice: notify.notify_notice(n))  # duplicates are ignored

        for event in self.events.values():
            if event.status == Event.Status.PUBLISHED and event.ends_at > self.now:
                self.backdated(event.created_at, lambda e=event: notify.notify_event_published(e))
            elif event.status == Event.Status.CANCELLED:
                self.backdated(self.ago(days=1), lambda e=event: notify.notify_event_cancelled(e))

        S = CollaborationRequest.Status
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
            self.backdated(when, lambda r=req: notify.notify_collaboration_request(r))
            if req.status in (S.ACCEPTED, S.REJECTED):
                self.backdated(req.responded_at, lambda r=req: notify.notify_collaboration_response(r, r.status))
            elif req.status == S.CANCELLED:
                self.backdated(req.responded_at, lambda r=req: notify.notify_collaboration_cancelled(r))

        for spec in a["reports"]:
            target = {"club": self.club_objs[spec["club"]]} if spec.get("club") else {"event": self.events[spec["event"]]}
            report, created = ContentReport.objects.get_or_create(
                reporter=student(spec["reporter"]).user, **target,
                defaults={"reason": spec["reason"], "details": spec["details"], "status": spec["status"]})
            if created:
                ContentReport.objects.filter(pk=report.pk).update(created_at=self.ago(days=spec["days_ago"]))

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
