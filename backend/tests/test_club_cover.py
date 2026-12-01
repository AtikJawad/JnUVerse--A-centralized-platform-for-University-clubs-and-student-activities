"""Club cover photo (showcase Phase 6): PUT/DELETE /api/clubs/{slug}/cover/, same rules as the logo."""
import io

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from tests.helpers import make_club, make_student

pytestmark = pytest.mark.django_db


def jpeg(size=(60, 20)):
    buf = io.BytesIO()
    Image.new("RGB", size, "green").save(buf, "JPEG")
    return buf.getvalue()


def upload(content=None, name="cover.jpg", ctype="image/jpeg"):
    return {"cover": SimpleUploadedFile(name, content if content is not None else jpeg(), content_type=ctype)}


def auth(api, login, email):
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {login(email).data['access']}")


def url(club):
    return f"/api/clubs/{club.slug}/cover/"


def test_club_without_cover_returns_null(api, club):
    r = api.get(f"/api/clubs/{club.slug}/")
    assert r.status_code == 200 and r.data["cover"] is None
    assert api.get("/api/clubs/").data["results"][0]["cover"] is None


def test_owner_uploads_replaces_and_removes_cover(api, club, login):
    auth(api, login, "op@example.com")
    r = api.put(url(club), upload(), format="multipart")
    assert r.status_code == 200 and "clubs/covers/" in r.data["cover"]
    club.refresh_from_db()
    first = club.cover_image.name
    assert first.startswith("clubs/covers/") and first.endswith(".jpg")
    api.credentials()
    assert api.get(f"/api/clubs/{club.slug}/").data["cover"] == r.data["cover"]  # public

    auth(api, login, "op@example.com")
    api.put(url(club), upload(), format="multipart")
    club.refresh_from_db()
    assert club.cover_image.name != first and not club.cover_image.storage.exists(first)  # old file deleted

    assert api.delete(url(club)).status_code == 204
    club.refresh_from_db()
    assert not club.cover_image
    assert api.delete(url(club)).status_code == 204  # idempotent


def test_cover_does_not_touch_logo(api, club, login):
    auth(api, login, "op@example.com")
    api.put(url(club), upload(), format="multipart")
    club.refresh_from_db()
    assert not club.logo_image


def test_only_the_owner_can_change_the_cover(api, club, login):
    make_club(name="Other Club", email="other@example.com")
    auth(api, login, "other@example.com")
    assert api.put(url(club), upload(), format="multipart").status_code == 403
    assert api.delete(url(club)).status_code == 403
    make_student()
    auth(api, login, "s1@example.com")
    assert api.put(url(club), upload(), format="multipart").status_code == 403
    api.credentials()
    assert api.put(url(club), upload(), format="multipart").status_code in (401, 403)
    club.refresh_from_db()
    assert not club.cover_image


@pytest.mark.parametrize("content,name", [(b"not an image", "c.jpg"), (b"<script>alert(1)</script>", "c.png")])
def test_invalid_content_rejected(api, club, login, content, name):
    auth(api, login, "op@example.com")
    r = api.put(url(club), upload(content, name), format="multipart")
    assert r.status_code == 400 and "cover" in r.data


def test_missing_and_oversize_rejected(api, club, login, settings):
    auth(api, login, "op@example.com")
    assert api.put(url(club), {}, format="multipart").status_code == 400
    settings.CLUB_COVER_MAX_BYTES = 100
    assert api.put(url(club), upload(), format="multipart").status_code == 400


def test_unknown_club_404(api, club, login):
    auth(api, login, "op@example.com")
    assert api.put("/api/clubs/nope/cover/", upload(), format="multipart").status_code == 404
