# Showcase Work — Backend Handoff (Anik)

**For:** the frontend side and the team, written like a backend handoff  
**Author:** Anik Khondokar, who does both the frontend and the backend parts of the showcase work  
**Started:** 2026-11-29  
**Status:** Phase 5 done (2026-12-01): the live site now shows only the showcase data. Phase 6 (screen walkthrough) next.

---

## 1. Why this folder exists

The other files in `frontend/docs/backend-handoff/` are Atik's backend handoffs. For the demo showcase, Anik changes the backend himself: a new management command that loads realistic demo data, the data files, and the images. This folder records each of those backend changes the same way: what changed, how to run it, what it does to the database, and how it was tested.

What Atik needs to know is in `backend/docs/frontend-handoff/showcase/`. The full plan, including team names and student IDs, is private in `docs/showcase/` (git-ignored).

## 2. Ground rules for the backend changes

- **New files only** where possible (`seed_showcase` command, `backend/data/showcase/`, one test). Atik's files are not edited without telling him.
- **No API change.** Endpoints, fields and response shapes stay as in `docs/api/openapi.yml`; `npm run audit:api` must stay 64/64.
- **Tested on a local database first.** The live (shared Supabase) database is only written to with Anik's explicit go-ahead.
- **Every write to the shared database is recorded** here and in `backend/FRONTEND_REQUIREMENTS.md` ("Changes Made on the Shared Database").

## 3. Decisions that shape the data (2026-11-29)

| Topic | Decision |
|---|---|
| Size | As simple as possible while showing every feature: about 6 clubs, 6 team members plus about 15 invented students, about 20 events |
| Students | Team members (batch 18, real IDs from the proposal) and invented students (batches 19–21, real ID format with rolls 901–999) |
| Emails | `firstname.lastname.b<batch>@student.jnu.ac.bd`; club operators `<club>.club@student.jnu.ac.bd`. Login names only; JnUVerse sends no email |
| Password | One shared password for every showcase account (kept in the private accounts sheet, not in git; `seed_showcase --password`) |
| Data in git | The data files are committed (decided 2026-11-29); the password never is |
| Clubs | Invented; all created verified (admin approval is deferred, request 10) |
| Pictures | A logo per club and a designed graphic banner per event (no photos) |
| Old data | The "[DEMO]" data, "JnU IT Club" and "JnU Research Society" are removed from the live database |

## 4. Phases and their backend handoff files

| Phase | Backend part | File here | Status |
|:---:|---|---|:---:|
| 1 | None (frontend text only) | — | Done |
| 2 | Data files `backend/data/showcase/` | [PHASE_2_DATASET.md](PHASE_2_DATASET.md) | Done |
| 3 | Images `backend/data/showcase/images/` | [PHASE_3_IMAGES.md](PHASE_3_IMAGES.md) | Done |
| 4 | `seed_showcase` command and test | [PHASE_4_SEED_COMMAND.md](PHASE_4_SEED_COMMAND.md) | Done |
| 5 | Load onto the shared database | [PHASE_5_LIVE_LOAD.md](PHASE_5_LIVE_LOAD.md) | Done |
| 6 | Fixes found in the walkthrough (if any backend) | `PHASE_6_FIXES.md` | Planned |
| 7 | Reset before the demo; runbook update | `PHASE_7_RESET.md` | Planned |

## 5. Change log

- **2026-11-29:** Folder created. No backend change yet.
- **2026-11-29 (Phase 2):** Added `backend/data/showcase/` (`students.csv`, `clubs.json`, `activity.json`); registration page batch = ID year − 4. See `PHASE_2_DATASET.md`.
- **2026-11-29 (Phase 3):** Added `backend/data/showcase/images/` (6 logos, 20 banners, `CREDITS.md`) and the generator `frontend/scripts/showcase-images.mjs`; banner paths in `clubs.json` changed to `.jpg`. See `PHASE_3_IMAGES.md`.
- **2026-11-30 (Phase 3, version 2):** Logos and banners redrawn in a cartoon style at Anik's request (still images; sizes 50–115 KB). Same file names and paths.
- **2026-12-01 (Phase 3, final version):** Banners replaced with free Unsplash photos (credits per photo in `CREDITS.md`); logos redrawn as clean flat designs. Same file names and paths; folder now 4.5 MB.
- **2026-12-01 (Phase 4):** Added `seed_showcase` (`apps/accounts/management/commands/`) and `tests/test_seed_showcase.py`. Local test: backend 418 passed, counts match Phase 2, `test:journeys` 26/26, `audit:roles` 120/120. See `PHASE_4_SEED_COMMAND.md`.
- **2026-12-01 (Phase 5 prepared):** `seed_showcase` gained `--skip-images`, a remote-run image storage guard, and older-account clean-up in `--remove-legacy` (2 new tests, suite 420). Read-only database check and local rehearsal; see `PHASE_4_SEED_COMMAND.md` §3 and the private Phase 5 plan.
- **2026-12-01 (Phase 5 done):** Showcase loaded onto the shared database (one transaction; old `[DEMO]` data, the two test clubs and the team's Gmail test accounts removed). Command made faster for remote runs. Live checks all pass. See `PHASE_5_LIVE_LOAD.md`.
- **2026-12-01 (Phase 6, session 1):** Frontend fixes only, plus one data change: Anik's interests in `students.csv` gained Sports and Environment, so the dashboard suggests two clubs (live after the Phase 7 reload).
- **2026-12-01 (Phase 6, club cover photo):** New `Club.cover_image` (migration `clubs 0005`), `PUT`/`DELETE /api/clubs/{slug}/cover/`, `cover` in the club API, 8 tests (suite 431), spec updated, seed loads 6 covers. See `PHASE_6_CLUB_COVER.md`.
