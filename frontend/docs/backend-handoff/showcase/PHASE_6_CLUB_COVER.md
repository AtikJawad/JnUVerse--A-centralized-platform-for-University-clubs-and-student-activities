# Showcase Phase 6 — Club Cover Photo (Backend Handoff)

**Author:** Anik Khondokar · **Date:** 2026-12-01  
**Why:** The Stitch club profile design has a cover photo, but clubs only had a logo, so every club card showed the same blue gradient. Anik chose the real feature: operators upload a cover, like the logo.

---

## 1. What changed

| Path | Change |
|---|---|
| `apps/clubs/models.py` | `Club.cover_image = ImageField(upload_to=club_cover_path, blank=True)` |
| `apps/clubs/migrations/0005_club_cover_image.py` | New migration. It only adds the column (empty for existing clubs) |
| `config/images.py` | `club_cover_path` (`clubs/covers/<uuid>.<ext>`) and `club_cover_url` |
| `config/settings.py` | `CLUB_COVER_MAX_BYTES` (default 5 MB, the same as event banners) |
| `apps/clubs/serializers.py` | `ClubPublicSerializer.cover` (full URL or `null`, read-only); `ClubCoverUploadSerializer` |
| `apps/clubs/views.py`, `apps/clubs/urls.py` | `ClubCoverView`: `PUT` / `DELETE /api/clubs/{slug}/cover/`, built like `ClubLogoView` |
| `docs/api/openapi.yml` | The new path, `ClubCoverUpload` and `ClubPublic.cover`, added by hand in the file's existing style (61 lines; the rest of the file is untouched) |
| `tests/test_club_cover.py` | New, 8 tests |
| `apps/accounts/management/commands/seed_showcase.py` | Loads `clubs.json` → `cover`, and deletes cover files on reset |
| `backend/data/showcase/clubs.json`, `images/covers/` | A `cover` per club; 6 free Unsplash photos (credits in `images/CREDITS.md`) |

## 2. API

- `GET /api/clubs/` and `GET /api/clubs/{slug}/`: a new field `cover` (URL or `null`). Nothing else changed.
- `PUT /api/clubs/{slug}/cover/`: multipart field `cover`. JPEG, PNG or WebP, at most 5 MB and 4096 px. Owner operator only (403 otherwise). It replaces the old file and returns the club.
- `DELETE /api/clubs/{slug}/cover/`: 204, idempotent. Owner only.

## 3. Deploying (order matters)

1. Run `python manage.py migrate` against the shared database **before** the new code reaches Render. The new code reads `cover_image`, while the old code ignores the extra column, so migrating first is safe.
2. Push; Render deploys.
3. Load the covers: `seed_showcase --allow-remote` (attaches only what is missing), or at the next `--fresh` reload.

## 4. Verification

- **Backend:** 431 passed (8 new cover tests; the seed test checks covers too).
- **Local stack:**
  - real upload, replace and remove through the API;
  - `audit:api` 66/66 operations (the 2 new ones included);
  - `test:journeys` 26/26, `audit:roles` 120/120, `test:resilience` 9/9;
  - `audit:responsive` 62 screens with 0 findings.

## 5. Done on the live site (2026-12-01, Anik's go-ahead)

1. `migrate clubs 0005` on the shared database (only this migration was pending); the live site kept answering 200.
2. Pushed `71273ff`; Render and Vercel deployed.
3. `seed_showcase --allow-remote` (no reset) attached the 6 covers in about 1 minute; every count was unchanged. 6/6 covers open from Supabase; live journeys 26/26, resilience 9/9, roles 120/120.
