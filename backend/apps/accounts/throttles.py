"""Rate limits for the public account endpoints (brute-force and sign-up spam protection).

Rates come from settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"] (env: THROTTLE_LOGIN,
THROTTLE_LOGIN_IDENTIFIER, THROTTLE_REGISTER). Exceeding a limit returns 429 with Retry-After.
"""
import hashlib

from rest_framework.throttling import AnonRateThrottle, SimpleRateThrottle, UserRateThrottle


class LoginIPThrottle(AnonRateThrottle):
    scope = "login"


class LoginIdentifierThrottle(SimpleRateThrottle):
    """Limits login attempts per account (email or student ID), whatever IP they come from."""

    scope = "login_identifier"

    def get_cache_key(self, request, view):
        data = request.data
        ident = str(data.get("identifier", "")).strip().lower() if isinstance(data, dict) else ""
        if not ident:
            return None
        digest = hashlib.sha256(ident.encode()).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": digest}


class RegistrationThrottle(AnonRateThrottle):
    scope = "register"


class PasswordChangeThrottle(UserRateThrottle):
    """Limits password-change attempts per signed-in user (guessing the current password)."""

    scope = "password_change"
