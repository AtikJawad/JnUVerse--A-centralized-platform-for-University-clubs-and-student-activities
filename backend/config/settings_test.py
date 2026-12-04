"""Test settings: local PostgreSQL only. Never Supabase."""
import os

from .settings import *  # noqa: F401,F403

_host = os.environ.get("TEST_DB_HOST", "localhost")
if _host not in ("localhost", "127.0.0.1"):
    raise RuntimeError("Tests must run against a LOCAL PostgreSQL server, never a remote/Supabase one.")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("TEST_DB_NAME", "jnuverse"),
        "USER": os.environ.get("TEST_DB_USER", "postgres"),
        "PASSWORD": os.environ.get("TEST_DB_PASSWORD", "postgres"),
        "HOST": _host,
        "PORT": os.environ.get("TEST_DB_PORT", "5432"),
    }
}

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]  # faster tests

MIDDLEWARE = [m for m in MIDDLEWARE if "whitenoise" not in m]

# Rate limits are tested explicitly in tests/test_throttling.py; keep them out of the way elsewhere.
REST_FRAMEWORK = {**REST_FRAMEWORK, "DEFAULT_THROTTLE_RATES": {
    "login": "100000/min", "login_identifier": "100000/min", "register": "100000/min",
    "password_change": "100000/min"}}

import tempfile  # noqa: E402

MEDIA_ROOT = tempfile.mkdtemp(prefix="jnuverse-test-media-")
STORAGES = {**STORAGES, "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"}}  # never hit Supabase
