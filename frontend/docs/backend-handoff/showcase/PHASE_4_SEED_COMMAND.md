# Showcase Phase 4 — `seed_showcase` Command (Backend Handoff)

**Author:** Anik Khondokar · **Date:** 2026-12-01  
**Status:** Command and tests added. Tested on a local database only; **nothing has been written to the shared database** (that is Phase 5, with Anik's go-ahead).

---

## 1. What changed

| Path | Type | Purpose |
|---|---|---|
| `backend/apps/accounts/management/commands/seed_showcase.py` | New | Loads or removes the showcase dataset from `backend/data/showcase/` |
| `backend/tests/test_seed_showcase.py` | New | 6 tests: load, reload, reset, fresh, dry run, legacy removal, guards, conflict check |

No model, migration, endpoint, setting or existing file changed. `npm run audit:api` is unaffected.

## 2. Usage

Always add `--settings=config.settings_local` for a local run.

```
SHOWCASE_PASSWORD='…' python manage.py seed_showcase                # load (repeatable)
SHOWCASE_PASSWORD='…' python manage.py seed_showcase --fresh        # remove the showcase data, then load again
python manage.py seed_showcase --reset                              # remove the showcase data only
SHOWCASE_PASSWORD='…' python manage.py seed_showcase --remove-legacy  # also remove the [DEMO] data and the two test clubs
SHOWCASE_PASSWORD='…' python manage.py seed_showcase --dry-run      # print the summary, save nothing
```

- **Password:** taken from `--password` or `SHOWCASE_PASSWORD`. It must pass Django's password rules and is never printed. The real password is not in the repository; ask Anik.
- **Remote guard:** a database that is not on this machine needs `--allow-remote`, the same guard as `seed_demo_events`.
- **One transaction:** the whole run is saved or nothing is. Image files are deleted only after the delete has been saved.

## 3. What it does to the database

- **Creates:**
  - 21 valid-student records and 19 student accounts. Two team members are on the valid list only, so registration can be shown live.
  - 6 club operators and 6 clubs, with their logos.
  - 20 events with banners.
  - The activity: 37 follows, 38 memberships, 128 registrations (58 attended), 44 ratings, 9 notices, 4 collaborations and 4 reports.
  - About 156 notifications, sent through `apps.notifications.services` exactly as the API sends them.
- **Dates:** relative to the run, and back-dated so the platform looks used for about three months. Notifications older than 3 days are marked read.
- **Preflight check:** before writing anything, it stops with a list of conflicts if a student ID, email or club name is already used by data that is not showcase data. Nothing is overwritten.
- **`--reset`:** removes only the accounts listed in the data files (matched by exact email, never by domain), their clubs, and every row that points at them. Valid-student records go only when they carry the showcase email.
- **`--remove-legacy`:** runs `seed_demo_events --reset`, then removes the clubs "JnU IT Club" and "JnU Research Society", their operators and everything attached to them (decision D7). Since 2026-12-01 it also removes older accounts and valid-student records that use a showcase student ID with another email (decision D13); their emails are masked in the output.
- **`--skip-images`:** loads without logos and banners. A remote run (`--allow-remote`) refuses to start if images would be saved on the local disk instead of Supabase storage, unless `--skip-images` is given.

## 4. Verification (local PostgreSQL 16, 2026-12-01)

- **Backend suite:** 412 passed before the change, **418 passed** after it (6 new tests); **420** after the Phase 5 additions (2 more tests).
- **Local database (`settings_local`):** the counts match the Phase 2 design. A re-run and `--fresh` add nothing, and no image files are left behind.
- **Reports, all five return figures:**
  - club attendance 80–90 %, never above 100 %;
  - best-rated event: Line-Following Robot Workshop, 4.6;
  - department participation across 5 departments;
  - Anik's activity: 6 registrations, 4 attended.
- **Frontend against the local backend with showcase accounts:**
  - `test:journeys` **26/26**;
  - `audit:roles` **120/120**;
  - logos, banners and the Full, 1-seat-left, Cancelled and Ongoing states all show.

## 5. Notes for running locally

- If the backend runs on a port other than 8000, set `PUBLIC_BASE_URL` to that address, or image links point at port 8000.
- The test scripts accept the showcase accounts through `STUDENT_LOGIN`, `OPERATOR_LOGIN`, `OTHER_OPERATOR_LOGIN`, `DEMO_PASSWORD`, `APP_URL` and `API_URL`.
- `backend/data/student_records_sample.csv` (used by `bootstrap_local_demo`) contains three team members' real student IDs with other emails. On a database where it was imported, the preflight check stops for those three. Atik will be told before Phase 5.
