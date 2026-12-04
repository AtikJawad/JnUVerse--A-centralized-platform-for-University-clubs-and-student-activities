# Showcase Phase 6 — Student Profile Picture, Bio and Password Change (Backend Handoff)

**Author:** Anik Khondokar · **Date:** 2026-12-04  
**Why:** In the walkthrough of the profile page (screen 12), Anik asked for a profile picture that students choose from a set of male and female cartoon students, and a profile edit option. Name, student ID, department, batch and email stay locked: they come from the verified JnU student records.

---

## 1. What changed

| Path | Change |
|---|---|
| `apps/accounts/models.py` | `AVATAR_CHOICES` (`m1`–`m6`, `f1`–`f6`), `BIO_MAX_LENGTH = 160`; `StudentProfile.avatar` (`CharField(max_length=4, choices, blank=True)`) and `StudentProfile.bio` (`CharField(max_length=160, blank=True)`) |
| `apps/accounts/migrations/0003_student_avatar_bio.py` | New migration. It only adds the two columns (empty for existing students) |
| `apps/accounts/serializers.py` | `UserSerializer` gains `avatar` (key or `null`) and `bio`; new `ProfileUpdateSerializer` and `PasswordChangeSerializer` |
| `apps/accounts/views.py`, `urls.py` | `MeView.patch`; new `PasswordChangeView` at `POST /api/auth/me/password/` |
| `apps/accounts/throttles.py`, `config/settings.py`, `config/settings_test.py` | `PasswordChangeThrottle` (scope `password_change`, default `10/hour` per user, env `THROTTLE_PASSWORD_CHANGE`) |
| `apps/clubs/serializers.py` | `MembershipSerializer.avatar` (the student's key, `""` when none), so operators see pictures on the Members page |
| `docs/api/openapi.yml` | The new operations and fields, added by hand in the file's style (checked against `manage.py spectacular`: same paths and properties) |
| `apps/accounts/management/commands/seed_showcase.py`, `backend/data/showcase/students.csv` | A new `avatar` column; the seed gives new students their picture and fills in only empty ones on a reload (a student's own choice is kept); `tests/test_seed_showcase.py` +1 test |
| `tests/test_profile_edit.py` | New, 19 tests; `tests/test_throttling.py` +1 (password change rate limit); `tests/test_membership_review.py`: `avatar` added to the expected member fields |

The pictures themselves are 12 SVG files in the frontend (`frontend/public/avatars/<key>.svg`, drawn by `frontend/scripts/make-avatars.py`, no licence needed). The backend stores only the key.

## 2. API

- `GET /api/auth/me/`: new fields `avatar` (`"m1"`…`"f6"` or `null`) and `bio` (`""` or text; `null` for operators).
- `PATCH /api/auth/me/` (students only; operators get 403): body `{"avatar": "f3"}` and/or `{"bio": "..."}`. `avatar: ""` removes the picture. Unknown keys, a bio over 160 characters, or an empty body give 400. Other fields (name, batch…) are ignored. Returns the user.
- `POST /api/auth/me/password/` (any signed-in account): `{"current_password", "password", "password_confirm"}` → 204. 400 with a field error when the current password is wrong, the two don't match, the new one fails Django's password validators (same rules as registration), or it equals the current one. Rate limited per user (429 with `Retry-After`).
- `GET /api/clubs/{slug}/members/` and `/membership-requests/`: each row gains `avatar`.

## 3. Deploying (order matters) — done on 2026-12-04

1. Run `python manage.py migrate` against the shared database **before** the new code reaches Render. The old code ignores the two extra columns, so migrating first is safe.
2. Push; Render deploys.

## 4. Verification

- **Backend:** 452 passed (21 new tests).
- **Shared database (Anik's go-ahead, 2026-12-04):** `accounts 0003` migrated before the push; the 19 showcase students got their pictures.
- **Local stack:** picture, bio and password change done in the browser (wrong current password refused; the password was changed back afterwards); the operator's Members page shows the student's picture; `test:journeys` 26/26; `audit:api` all spec operations called; `audit:responsive` student and operator, 0 findings.
