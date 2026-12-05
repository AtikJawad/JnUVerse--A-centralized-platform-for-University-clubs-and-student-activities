"""seed_showcase (Week 10 showcase Phase 4): load, reload, reset, safety guards."""
from io import StringIO

import pytest
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.utils import timezone

from apps.accounts.management.commands.seed_showcase import load_data
from apps.accounts.models import Interest, User, ValidStudentRecord
from apps.clubs.models import Club, ClubFollow, ClubMembership
from apps.collaborations.models import CollaborationRequest
from apps.events.models import Event, EventRegistration
from apps.feedback.models import EventRating
from apps.notifications.models import Notice, Notification
from apps.reports.models import ContentReport
from tests.helpers import make_club, make_event, make_student

PW = "Showcase-Test-Pass-91"  # test only; the real showcase password is never in the repository
STUDENTS, CLUBS, ACTIVITY = load_data()
EVENTS = {e["key"]: e for c in CLUBS for e in c["events"]}


def seed(**options):
    out = StringIO()
    call_command("seed_showcase", stdout=out, **options)
    return out.getvalue()


def counts():
    return {
        "records": ValidStudentRecord.objects.count(),
        "users": User.objects.count(),
        "clubs": Club.objects.count(),
        "events": Event.objects.count(),
        "follows": ClubFollow.objects.count(),
        "memberships": ClubMembership.objects.count(),
        "registrations": EventRegistration.objects.count(),
        "ratings": EventRating.objects.count(),
        "notices": Notice.objects.count(),
        "notifications": Notification.objects.count(),
        "collaborations": CollaborationRequest.objects.count(),
        "reports": ContentReport.objects.count(),
    }


def expected():
    regs = ACTIVITY["registrations"]
    return {
        "records": len(STUDENTS),
        "users": sum(s["registered"] == "yes" for s in STUDENTS) + len(CLUBS),
        "clubs": len(CLUBS),
        "events": len(EVENTS),
        "follows": sum(len(v) for v in ACTIVITY["follows"].values()),
        "memberships": sum(len(keys) for by in ACTIVITY["memberships"].values() for keys in by.values()),
        "registrations": sum(len(r.get("registered", [])) + len(r.get("cancelled", [])) for r in regs.values()),
        "ratings": sum(len(v) for v in ACTIVITY["ratings"].values()),
        "notices": len(ACTIVITY["notices"]),
        "collaborations": len(ACTIVITY["collaborations"]),
        "reports": len(ACTIVITY["reports"]),
    }


@pytest.fixture(autouse=True)
def no_env_password(monkeypatch):
    monkeypatch.delenv("SHOWCASE_PASSWORD", raising=False)


@pytest.mark.django_db
def test_load_matches_the_data_files(api):
    out = seed(password=PW)
    got = counts()
    for key, value in expected().items():
        assert got[key] == value, key
    assert got["notifications"] > 0
    assert "Showcase data loaded" in out and PW not in out  # the password is never printed

    # every club has a logo and every event a banner, saved through storage
    assert not Club.objects.filter(logo_image="").exists()
    assert not Club.objects.filter(cover_image="").exists()
    assert not Event.objects.filter(banner="").exists()

    now = timezone.now()
    # attendance only on started events, ratings only from students who attended an ended event
    assert not EventRegistration.objects.filter(attended=True, event__starts_at__gt=now).exists()
    for r in EventRating.objects.select_related("event"):
        assert r.event.ends_at < now
        assert EventRegistration.objects.filter(event=r.event, student=r.student, attended=True).exists()
    # no event is over capacity
    for e in Event.objects.exclude(capacity=None):
        assert e.registrations.filter(status="registered").count() <= e.capacity

    # the live-demo states
    seminar = Event.objects.get(title=EVENTS["r3"]["title"])
    assert seminar.starts_at < now < seminar.ends_at  # happening now
    soccer = Event.objects.get(title=EVENTS["r4"]["title"])
    assert soccer.capacity - soccer.registrations.filter(status="registered").count() == 1  # one seat left
    assert Event.objects.get(title=EVENTS["r5"]["title"]).status == "draft"
    assert Notification.objects.filter(read_at__isnull=True).exists()
    assert Notification.objects.filter(read_at__isnull=False).exists()

    # the unregistered team members are on the valid list but have no account
    for s in (s for s in STUDENTS if s["registered"] != "yes"):
        assert ValidStudentRecord.objects.filter(student_id=s["student_id"]).exists()
        assert not User.objects.filter(email=s["email"]).exists()

    # showcase accounts can log in with the password given
    student = next(s for s in STUDENTS if s["registered"] == "yes")
    res = api.post("/api/auth/login/", {"identifier": student["email"], "password": PW}, format="json")
    assert res.status_code == 200
    res = api.post("/api/auth/login/", {"identifier": CLUBS[0]["operator_email"], "password": PW}, format="json")
    assert res.status_code == 200


@pytest.mark.django_db
def test_reload_adds_nothing_and_reset_removes_only_showcase_data():
    other_club = make_club(name="Not Showcase Club", email="other@example.com")
    other_student = make_student(jnu_id="B990000001", email="other.student@example.com")
    make_event(other_club)
    interests = Interest.objects.count()

    seed(password=PW)
    first = counts()
    seed(password=PW)
    assert counts() == first  # repeatable: no duplicates, no extra notifications

    seed(reset=True)
    assert Club.objects.count() == 1 and Club.objects.get() == other_club
    assert Event.objects.count() == 1
    assert User.objects.count() == 2 and User.objects.filter(pk=other_student.user_id).exists()
    assert ValidStudentRecord.objects.count() == 0
    assert Interest.objects.count() == interests
    assert EventRegistration.objects.count() == EventRating.objects.count() == Notification.objects.count() == 0


@pytest.mark.django_db
def test_fresh_reloads_and_dry_run_saves_nothing():
    seed(password=PW, dry_run=True)
    assert Club.objects.count() == 0 and User.objects.count() == 0
    seed(password=PW)
    first = counts()
    seed(password=PW, fresh=True)
    assert counts() == first


@pytest.mark.django_db
def test_remove_legacy_deletes_old_test_clubs():
    legacy = make_club(name="JnU Research Society", email="club1@example.com")
    make_event(legacy)
    out = seed(password=PW, remove_legacy=True)
    assert not Club.objects.filter(name="JnU Research Society").exists()
    assert not User.objects.filter(email="club1@example.com").exists()
    assert "Removed legacy clubs" in out
    assert Club.objects.count() == len(CLUBS)


@pytest.mark.django_db
def test_guards(monkeypatch):
    with pytest.raises(CommandError, match="password"):
        seed()
    with pytest.raises(CommandError, match="Password rejected"):
        seed(password="12345678")
    monkeypatch.setitem(settings.DATABASES["default"], "HOST", "db.example.supabase.co")
    with pytest.raises(CommandError, match="not local"):
        seed(password=PW)
    assert Club.objects.count() == 0


@pytest.mark.django_db
def test_conflicting_student_record_stops_before_any_change():
    team = STUDENTS[0]
    ValidStudentRecord.objects.create(student_id=team["student_id"], full_name=team["full_name"],
                                      email="someone.else@example.com")
    with pytest.raises(CommandError, match="Conflicts"):
        seed(password=PW)
    assert Club.objects.count() == 0 and User.objects.count() == 0
    assert ValidStudentRecord.objects.get().email == "someone.else@example.com"  # untouched


@pytest.mark.django_db
def test_remove_legacy_replaces_older_accounts_on_showcase_ids():
    team = next(s for s in STUDENTS if s["registered"] == "yes")
    unregistered = next(s for s in STUDENTS if s["registered"] != "yes")
    ValidStudentRecord.objects.create(student_id=team["student_id"], full_name="x", email="old.team@gmail.com")
    ValidStudentRecord.objects.create(student_id=unregistered["student_id"], full_name="y", email="old.other@gmail.com")
    old = make_student(jnu_id=team["student_id"], email="old.team@gmail.com")
    keep = make_student(jnu_id="B990000002", email="keep.me@gmail.com")
    with pytest.raises(CommandError, match="Conflicts"):
        seed(password=PW)  # without --remove-legacy the conflict stops the run

    out = seed(password=PW, remove_legacy=True)
    assert not User.objects.filter(pk=old.user_id).exists()
    assert User.objects.filter(pk=keep.user_id).exists()  # other accounts stay
    assert ValidStudentRecord.objects.get(student_id=team["student_id"]).email == team["email"]
    assert ValidStudentRecord.objects.get(student_id=unregistered["student_id"]).email == unregistered["email"]
    assert "old…@gmail.com" in out and "old.team@gmail.com" not in out  # emails are masked in the output


@pytest.mark.django_db
def test_remote_run_refuses_local_image_storage(monkeypatch):
    monkeypatch.setitem(settings.DATABASES["default"], "HOST", "db.example.supabase.co")
    with pytest.raises(CommandError, match="broken images"):
        seed(password=PW, allow_remote=True)
    monkeypatch.setitem(settings.DATABASES["default"], "HOST", "localhost")
    seed(password=PW, skip_images=True)
    assert Club.objects.count() == len(CLUBS) and not Club.objects.exclude(logo_image="").exists()
    assert not Event.objects.exclude(banner="").exists()


@pytest.mark.django_db
def test_reports_get_believable_sent_and_updated_dates():
    """Showcase Phase 6: a reviewed report was updated after it was sent; a new one was not (My Reports)."""
    seed(password=PW)
    for report in ContentReport.objects.all():
        if report.status == ContentReport.Status.OPEN:
            assert report.updated_at == report.created_at
        else:
            assert report.updated_at > report.created_at


@pytest.mark.django_db
def test_seeded_notices_are_not_marked_edited():
    """Walkthrough screen 25: the Notices page shows "Edited" when updated_at is later than created_at."""
    seed(password=PW)
    assert Notice.objects.exists()
    for notice in Notice.objects.all():
        assert notice.updated_at == notice.created_at


@pytest.mark.django_db
def test_students_get_their_avatar_but_a_chosen_one_is_kept():
    """Showcase Phase 6: every registered showcase student has a picture from students.csv."""
    from apps.accounts.models import StudentProfile

    seed(password=PW)
    profiles = StudentProfile.objects.filter(jnu_student_id__startswith="B")
    assert profiles.exists() and not profiles.filter(avatar="").exists()
    anik = StudentProfile.objects.get(full_name="Anik Khondokar")
    assert anik.avatar == "m1"
    anik.avatar = "f5"  # the student picks another picture
    anik.save()
    StudentProfile.objects.filter(full_name="Atik Jawad").update(avatar="")
    seed(password=PW)  # reload: the chosen picture stays, an empty one is filled in
    assert StudentProfile.objects.get(full_name="Anik Khondokar").avatar == "f5"
    atik_avatar = next(s["avatar"] for s in STUDENTS if s["full_name"] == "Atik Jawad")
    assert atik_avatar.startswith("m")  # a male picture for a male student
    assert StudentProfile.objects.get(full_name="Atik Jawad").avatar == atik_avatar
