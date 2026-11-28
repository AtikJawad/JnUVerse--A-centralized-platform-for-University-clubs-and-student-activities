# Week 10 Backend Handoff — Finalization and delivery

For the frontend developer (Anik / Antigravity). Written by the backend side; nothing in this week was executed in the authoring environment, so the tester must run the checks in section 4.

## 1. What changed
- **Rate limiting** on `POST /api/auth/login/` (30/min per IP, 10/min per account) and both registration endpoints (20/hour per IP).
- **Production hardening:** `DEBUG=False` now requires a real `DJANGO_SECRET_KEY` (app refuses to start otherwise); secure cookies, HSTS (30 days), nosniff, `X-Frame-Options: DENY`.
- **Tests:** `tests/test_throttling.py`; constraint-existence and migration-sync tests in `tests/test_db_constraints.py`.
- **Docs:** `backend/docs/SECURITY_REVIEW.md`, `backend/docs/DEMO_RUNBOOK.md`, updated root `README.md`.
- No endpoint, field or response shape changed. `docs/api/openapi.yml` should not change (throttling adds no schema), but regenerate and audit to be sure.

## 2. Frontend action: handle HTTP 429
Login and registration can now return:
```
HTTP 429  {"detail": "Request was throttled. Expected available in 42 seconds."}
Retry-After: 42
```
Show a friendly message ("Too many attempts, try again in about a minute") instead of the generic failure. Note the per-account limit counts a correct password too, so a locked account cannot log in until the window passes. Automated test loops that log in repeatedly as one account (more than 10 per minute) will hit this; reuse tokens instead.

## 3. Deployment configuration (Render and Vercel)
| Where | Setting |
|---|---|
| Render | `DJANGO_DEBUG=False`, `DJANGO_SECRET_KEY` (**must exist or the service will not boot**), `DJANGO_ALLOWED_HOSTS=jnuverse-a-centralized-platform-for.onrender.com`, `CORS_ALLOWED_ORIGINS` including `https://jnuverse.vercel.app` (and `http://localhost:5173` only if wanted), DB_* values, `USE_SUPABASE_STORAGE=True` and the `SUPABASE_*` values |
| Vercel | `VITE_API_BASE_URL` = the Render URL |
| Both | Keep the Render keep-alive workflow; do not commit `.env` files |

The checklist's "14 constraints" is stale: there are 16 named constraints, all checked by tests.

## 4. Verification to run (tester)
```
cd backend
python -m pytest                          # whole suite incl. new throttle and constraint tests
python manage.py check --deploy           # with production env values
python manage.py migrate --check          # against Supabase
python manage.py spectacular --file ../docs/api/openapi.yml
cd ../frontend && npm run audit:api
```
If `test_models_and_migrations_are_in_sync` fails, a model change has no migration: run `python manage.py makemigrations` and commit the result. Then re-seed demo data shortly before the demo and rehearse using `DEMO_RUNBOOK.md`.

## 5. Open items
Browser QA and the Week 9 integration report remain with the tester. Known limitations are listed in `SECURITY_REVIEW.md` section 6.
