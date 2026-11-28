# JnUVerse Backend — Security Review (Week 10)

Reviewed by reading the code at the Week 10 state, plus the automated tests. `python manage.py check --deploy` was not run for this write-up; run it as shown in section 7.

## 1. Summary

| Area | Result |
|---|---|
| Secrets in git | None found. Only `backend/.env.example` and `frontend/.env.example` are tracked (placeholders). `.env` files are git-ignored. |
| Authentication | JWT (access 30 min, refresh 7 days). Logins accept student ID or email. Failed logins return one generic message. |
| Authorization | Two roles. Every write endpoint is limited to the right role and the owning club. Checked by the test suite and the frontend role matrix (`npm run audit:roles`). |
| Privacy | Student emails are never returned to club operators. Draft events are hidden from everyone except the owning operator. Student activity reports are private to the student. |
| Input validation | Serializers validate all input. Uploaded images are checked by content, size and dimensions. A sweep test calls every route with hostile input as every role and asserts no `500`. |
| Rate limiting | Added in Week 10 on login and registration (section 4). |
| Database integrity | 16 named constraints, all verified to exist in the database and enforced (section 5). |
| Production configuration | `DEBUG` must be off with a real secret key, or the app refuses to start. Secure cookies, HSTS and nosniff are on in production. |

## 2. Secrets and configuration
- All secrets come from environment variables: `DJANGO_SECRET_KEY`, `DB_*`, `SUPABASE_S3_*`.
- **New:** with `DJANGO_DEBUG=False`, the app raises an error at startup if `DJANGO_SECRET_KEY` is missing or still the development default. A misconfigured deploy fails loudly instead of running with a public key.
- The demo passwords (`Demo-Pass-12345`, `Str0ng-Pass-123`) exist only for `[DEMO]` accounts and the local stack. Do not use them for real accounts.

## 3. Access control
| Rule | Where enforced |
|---|---|
| Only the owning operator edits a club, its logo, its events, banners, attendance and reports | Permission classes and ownership checks in each view |
| Only students register for events, follow clubs, rate and request membership | `IsStudent` |
| Others' draft events return 404, not 403 | `event_queryset()` visibility filter |
| Membership lists never contain email | `MembershipSerializer` fields |
| Ratings only for registered students, only after the event ends, within the rating window | Rating view rules |
| Only the target club accepts or rejects a collaboration; only the sender withdraws it | Collaboration views |

## 4. Rate limiting (new)
| Endpoint | Limit | Env override |
|---|---|---|
| `POST /api/auth/login/` | 30 per minute per IP, and 10 per minute per account (email or student ID) | `THROTTLE_LOGIN`, `THROTTLE_LOGIN_IDENTIFIER` |
| `POST /api/auth/register/student/` and `/club/` | 20 per hour per IP | `THROTTLE_REGISTER` |

Going over a limit returns `429 Too Many Requests` with a `Retry-After` header. The per-account limit counts every attempt, including a correct password, so a guessed-at account is locked for about a minute.

Limits and caveats:
- Counters are stored in each server process's memory. With several workers, the effective limit is higher (per worker), and a restart clears the counters. A shared cache (for example Redis) would fix this and is out of scope.
- Behind Render's proxy the IP seen by the app may be the proxy's. The per-account limit protects against password guessing in either case. Leave `THROTTLE_NUM_PROXIES` unset unless you have confirmed the proxy count.

## 5. Database constraints (16 named, plus unique fields)
| Table / rule | Constraint |
|---|---|
| Club | `club_name_ci_unique` (name, ignoring case) · `club_follow_unique` · `club_membership_unique` |
| Event | `event_ends_after_start` · `event_capacity_positive` |
| Registration | `event_registration_unique` |
| Rating | `event_rating_unique` · `event_rating_1_to_5` |
| Collaboration | `collab_no_self_request` · `collab_one_pending_per_pair` |
| Notice | `notice_department_target_consistent` |
| Notification | `notification_notice_once` · `notification_event_type_once` |
| Report | `report_exactly_one_target` · `report_once_per_club` · `report_once_per_event` |

Also unique: user email, student ID, club name and slug, one club per operator. `tests/test_db_constraints.py` checks that each constraint exists in the database (so a deploy with a missing migration is caught), that models and migrations are in sync, and that the rules are enforced. The earlier handoff mentioned 14 constraints; the code has 16.

## 6. Known limitations (be honest about these in the demo)
- **No account lockout, password reset or email verification.** Rate limiting only slows guessing. Password reset needs an email provider, which was never chosen.
- **Logout does not revoke tokens.** The token blacklist is not enabled, so a stolen refresh token works until it expires (7 days).
- **Password similarity check is ineffective at registration**: the validator is configured, but the user's email and student ID are not passed to it. Length, common-password and all-numeric checks work.
- **Images are public.** Logos and banners live in a public bucket by design; anyone with a URL can view them. File names are random, so URLs cannot be guessed.
- **Content reports are stored only.** Resolution happens in Django admin; there is no moderation API.
- **Executive committee, email notifications, legal pages, supported-browser statement** were not built (open items in the SRS confirmation list).
- **Shared free-tier hosting**: the first request after idle takes up to a minute (keep-alive workflow mitigates it).

## 7. Production checklist (Render)
Set these environment variables:

| Variable | Value |
|---|---|
| `DJANGO_DEBUG` | `False` |
| `DJANGO_SECRET_KEY` | long random value (required, or the app will not start) |
| `DJANGO_ALLOWED_HOSTS` | `jnuverse-a-centralized-platform-for.onrender.com` |
| `CORS_ALLOWED_ORIGINS` | `https://jnuverse.vercel.app` (add `http://localhost:5173` only for development) |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_SSLMODE` | Supabase PostgreSQL values |
| `USE_SUPABASE_STORAGE` | `True`, with the `SUPABASE_S3_*` and `SUPABASE_PUBLIC_MEDIA_DOMAIN` values from `.env.example` |

Verify before the demo (from `backend/`, with the production values in your shell or `.env`):
```
python manage.py check --deploy
python manage.py migrate --check          # exits non-zero if migrations are pending
```
Expected: no errors. A warning that `SECURE_SSL_REDIRECT` is off (W008) is intentional because Render redirects HTTP to HTTPS itself. Then open `/api/health/` and `/api/docs/` on the deployed URL.
