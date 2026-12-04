"""Student profile edit (showcase Phase 6, screen 12): picture + bio (PATCH /api/auth/me/) and
password change (POST /api/auth/me/password/)."""
import pytest
from django.core.cache import cache

from apps.clubs.models import ClubMembership
from tests.helpers import PASSWORD, make_club, make_student

pytestmark = pytest.mark.django_db
NEW = "Brand-New-Pass-456"


@pytest.fixture(autouse=True)
def _clear_throttles():
    cache.clear()
    yield
    cache.clear()


def auth(api, login, email, password=PASSWORD):
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {login(email, password).data['access']}")


def test_me_has_avatar_and_bio(api, login):
    make_student()
    auth(api, login, "s1@example.com")
    r = api.get("/api/auth/me/")
    assert r.status_code == 200 and r.data["avatar"] is None and r.data["bio"] == ""


def test_student_sets_avatar_and_bio(api, login):
    profile = make_student()
    auth(api, login, "s1@example.com")
    r = api.patch("/api/auth/me/", {"avatar": "f3", "bio": "  CSE student who loves robots.  "}, format="json")
    assert r.status_code == 200 and r.data["avatar"] == "f3" and r.data["bio"] == "CSE student who loves robots."
    profile.refresh_from_db()
    assert profile.avatar == "f3"
    # only the bio; the avatar stays
    r = api.patch("/api/auth/me/", {"bio": ""}, format="json")
    assert r.data["avatar"] == "f3" and r.data["bio"] == ""
    # clearing the picture
    r = api.patch("/api/auth/me/", {"avatar": ""}, format="json")
    assert r.data["avatar"] is None


@pytest.mark.parametrize("body", [{"avatar": "x9"}, {"avatar": "m7"}, {"bio": "a" * 161}, {}])
def test_invalid_profile_update_rejected(api, login, body):
    make_student()
    auth(api, login, "s1@example.com")
    assert api.patch("/api/auth/me/", body, format="json").status_code == 400


def test_locked_fields_are_ignored(api, login):
    profile = make_student()
    auth(api, login, "s1@example.com")
    api.patch("/api/auth/me/", {"bio": "hi", "full_name": "Someone Else", "batch": 1, "department": "Physics"}, format="json")
    profile.refresh_from_db()
    assert (profile.full_name, profile.batch) == ("Test Student", 22)


def test_operator_and_visitor_cannot_patch_profile(api, login, club):
    auth(api, login, "op@example.com")
    assert api.patch("/api/auth/me/", {"bio": "x"}, format="json").status_code == 403
    api.credentials()
    assert api.patch("/api/auth/me/", {"bio": "x"}, format="json").status_code == 401


def test_change_password(api, login):
    make_student()
    auth(api, login, "s1@example.com")
    r = api.post("/api/auth/me/password/", {"current_password": PASSWORD, "password": NEW, "password_confirm": NEW}, format="json")
    assert r.status_code == 204
    api.credentials()
    assert login("s1@example.com", PASSWORD).status_code == 400
    assert login("s1@example.com", NEW).status_code == 200


@pytest.mark.parametrize("body,field", [
    ({"current_password": "wrong-pass-1", "password": NEW, "password_confirm": NEW}, "current_password"),
    ({"current_password": PASSWORD, "password": NEW, "password_confirm": NEW + "x"}, "password_confirm"),
    ({"current_password": PASSWORD, "password": "12345678", "password_confirm": "12345678"}, "password"),
    ({"current_password": PASSWORD, "password": PASSWORD, "password_confirm": PASSWORD}, "password"),
])
def test_bad_password_change_rejected(api, login, body, field):
    make_student()
    auth(api, login, "s1@example.com")
    r = api.post("/api/auth/me/password/", body, format="json")
    assert r.status_code == 400 and field in r.data
    api.credentials()
    assert login("s1@example.com", PASSWORD).status_code == 200  # unchanged


def test_operator_can_change_password_too(api, login, club):
    auth(api, login, "op@example.com")
    r = api.post("/api/auth/me/password/", {"current_password": PASSWORD, "password": NEW, "password_confirm": NEW}, format="json")
    assert r.status_code == 204


def test_password_change_needs_sign_in(api):
    r = api.post("/api/auth/me/password/", {"current_password": PASSWORD, "password": NEW, "password_confirm": NEW}, format="json")
    assert r.status_code == 401


def test_member_list_shows_avatar(api, login, club):
    profile = make_student()
    profile.avatar = "m4"
    profile.save()
    ClubMembership.objects.create(club=club, student=profile, status=ClubMembership.Status.APPROVED)
    auth(api, login, "op@example.com")
    r = api.get(f"/api/clubs/{club.slug}/members/")
    rows = r.data["results"] if isinstance(r.data, dict) else r.data
    assert r.status_code == 200 and rows[0]["avatar"] == "m4"
