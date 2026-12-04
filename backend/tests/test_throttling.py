import pytest
from django.core.cache import cache
from rest_framework.throttling import SimpleRateThrottle

from tests.helpers import club_payload, student_payload

pytestmark = pytest.mark.django_db
LOGIN, S_REG, C_REG = "/api/auth/login/", "/api/auth/register/student/", "/api/auth/register/club/"


@pytest.fixture(autouse=True)
def clean_cache():
    cache.clear()
    yield
    cache.clear()


def bad_login(api, ident="s1@example.com"):
    return api.post(LOGIN, {"identifier": ident, "password": "wrong"}, format="json")


def test_login_attempts_per_account_are_limited(api, student, monkeypatch):
    monkeypatch.setitem(SimpleRateThrottle.THROTTLE_RATES, "login_identifier", "3/min")
    assert [bad_login(api).status_code for _ in range(3)] == [400, 400, 400]
    blocked = bad_login(api)
    assert blocked.status_code == 429 and "Retry-After" in blocked
    assert api.post(LOGIN, {"identifier": "s1@example.com", "password": "Str0ng-Pass-123"},
                    format="json").status_code == 429  # the lock applies to the account, even with the right password
    assert bad_login(api, "someone.else@example.com").status_code == 400  # other accounts are unaffected


def test_account_identifier_is_case_insensitive(api, student, monkeypatch):
    monkeypatch.setitem(SimpleRateThrottle.THROTTLE_RATES, "login_identifier", "2/min")
    bad_login(api, "S1@Example.com")
    bad_login(api, "s1@example.com")
    assert bad_login(api, " S1@EXAMPLE.COM ").status_code == 429


def test_login_attempts_per_ip_are_limited(api, monkeypatch):
    monkeypatch.setitem(SimpleRateThrottle.THROTTLE_RATES, "login", "2/min")
    assert bad_login(api, "a@example.com").status_code == 400
    assert bad_login(api, "b@example.com").status_code == 400
    assert bad_login(api, "c@example.com").status_code == 429


def test_registration_is_limited(api, monkeypatch):
    monkeypatch.setitem(SimpleRateThrottle.THROTTLE_RATES, "register", "2/hour")
    assert api.post(S_REG, student_payload(), format="json").status_code == 400  # no matching record
    assert api.post(C_REG, club_payload(club_name=""), format="json").status_code == 400
    assert api.post(S_REG, student_payload(), format="json").status_code == 429


def test_junk_login_bodies_do_not_crash_the_throttle(api):
    for body in ([], "text", {"identifier": None}, {"identifier": ["a"]}, {}):
        assert api.post(LOGIN, body, format="json").status_code in (400, 429)


def test_password_change_is_rate_limited(api, login, monkeypatch):
    """Guessing the current password is limited per signed-in user (showcase Phase 6)."""
    from tests.helpers import make_student

    monkeypatch.setitem(SimpleRateThrottle.THROTTLE_RATES, "password_change", "2/hour")
    make_student()
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {login('s1@example.com').data['access']}")
    body = {"current_password": "wrong-pass-1", "password": "Another-Pass-789", "password_confirm": "Another-Pass-789"}
    codes = [api.post("/api/auth/me/password/", body, format="json").status_code for _ in range(3)]
    assert codes == [400, 400, 429]
