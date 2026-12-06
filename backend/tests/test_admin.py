"""Django admin for the platform team (walkthrough screen 30, Anik, 2026-12-06)."""
from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.test import Client
from django.urls import reverse
from django.utils import timezone

from apps.collaborations.models import CollaborationRequest
from apps.reports.models import ContentReport
from tests.helpers import make_club, make_event, make_student

pytestmark = pytest.mark.django_db


@pytest.fixture
def admin_client():
    user = get_user_model().objects.create_superuser("team@example.com", "Team-pass-123")
    c = Client()
    c.force_login(user)
    return c


@pytest.fixture
def report(student, club):
    r = ContentReport.objects.create(reporter=student.user, club=club, reason="spam", details="Looks like spam")
    old = timezone.now() - timedelta(days=3)
    ContentReport.objects.filter(pk=r.pk).update(created_at=old, updated_at=old)
    r.refresh_from_db()
    return r


def test_branding_and_sections(admin_client):
    page = admin_client.get("/admin/").content.decode()
    assert "JnUVerse admin" in page and "Platform team" in page
    for section in ("Content reports", "Events", "Collaboration requests", "Event ratings", "Users"):
        assert section in page


def test_report_reads_plainly_and_only_status_changes(admin_client, report, club):
    assert str(report) == f"Spam report on {club.name}"
    url = reverse("admin:reports_contentreport_change", args=[report.pk])
    page = admin_client.get(url).content.decode()
    assert 'name="status"' in page
    for field in ("reporter", "club", "event", "reason", "details"):
        assert f'name="{field}"' not in page  # read-only: shown, not editable
    assert "open on the website" in page
    # a forged POST can't change what the student sent
    admin_client.post(url, {"status": "under_review", "reason": "other", "details": "changed"})
    report.refresh_from_db()
    assert report.status == "under_review" and report.reason == "spam" and report.details == "Looks like spam"


def test_reports_cannot_be_added_in_admin(admin_client):
    assert admin_client.get(reverse("admin:reports_contentreport_add")).status_code == 403


def test_bulk_action_sets_status_and_updated_date(admin_client, report):
    before = report.updated_at
    admin_client.post(reverse("admin:reports_contentreport_changelist"),
                      {"action": "mark_resolved", "_selected_action": [str(report.pk)]})
    report.refresh_from_db()
    assert report.status == "resolved" and report.updated_at > before  # My Reports shows "Updated …"


def test_reports_search(admin_client, report):
    page = admin_client.get(reverse("admin:reports_contentreport_changelist"), {"q": "spam"}).content.decode()
    assert "1 content report" in page and "Club: Test Club" in page


def test_read_only_sections(admin_client, club):
    other = make_club(name="Other Club", email="other@example.com")
    event = make_event(club)
    collab = CollaborationRequest.objects.create(requesting_club=club, target_club=other, title="Joint show")
    for name, obj in (("events_event", event), ("collaborations_collaborationrequest", collab)):
        assert admin_client.get(reverse(f"admin:{name}_changelist")).status_code == 200
        assert admin_client.get(reverse(f"admin:{name}_change", args=[obj.pk])).status_code == 200  # view only
        assert admin_client.get(reverse(f"admin:{name}_add")).status_code == 403
    admin_client.post(reverse("admin:events_event_change", args=[event.pk]), {"title": "Hacked"})
    event.refresh_from_db()
    assert event.title != "Hacked"


def test_users_page_hides_the_raw_password(admin_client):
    user = make_student(jnu_id="B220305099", email="someone@example.com").user
    page = admin_client.get(reverse("admin:accounts_user_change", args=[user.pk])).content.decode()
    assert 'name="password"' not in page  # shown as a hashed summary with a "Reset password" link
    assert 'href="../password/"' in page  # Django's own "change / reset password" form
    assert admin_client.get(reverse("admin:auth_user_password_change", args=[user.pk])).status_code == 200
