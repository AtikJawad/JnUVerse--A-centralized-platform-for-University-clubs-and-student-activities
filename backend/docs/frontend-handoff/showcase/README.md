# Showcase Work — What the Backend Needs to Know

**To:** Atik Jawad (backend)  
**From:** Anik Khondokar  
**Started:** 2026-11-29  
**Status:** Phase 5 done (2026-12-01): **the live site now shows only the showcase data.** The old demo accounts, both test clubs and the team's Gmail test accounts are gone. None of your files changed.

---

## 1. Summary

For the final demo, Anik is replacing the "[DEMO]" data with realistic showcase data: the team as students, invented clubs with logos, events with banners, and every platform action done at least once (follows, memberships, registrations, attendance, ratings, notices, notifications, collaborations, reports), so all five analytical reports have real figures. Anik does both the frontend and the backend parts.

Details of each backend change Anik makes are in `frontend/docs/backend-handoff/showcase/`. This folder lists only what affects you.

## 2. What will affect you

| What | When | Effect on your work |
|---|---|---|
| New command `seed_showcase` (`apps/accounts/management/commands/seed_showcase.py`), data in `backend/data/showcase/`, new test file `tests/test_seed_showcase.py` (6 tests) | Phase 4, **done** | None of your files edited. Your suite now has 418 tests, all passing |
| Old demo data removed from the shared database: every "[DEMO]" club, event and notice, the `demo…@demo.jnuverse.test` accounts, `DEMO0001–0005` student records, **"JnU IT Club" and "JnU Research Society"** (`club1@example.com`) | Phase 5, only with Anik's go-ahead | `DEMO_RUNBOOK.md` and `LOCAL_TEST_STACK.md` refer to these accounts; they will be updated together with you. `seed_demo_events` and `bootstrap_local_demo` keep working on local databases |
| **Your Gmail test account on student ID B220305043**, plus Tahmida's and Anik's Gmail test accounts and the 3 matching sample student records (from `student_records_sample.csv`) are deleted (decision D13, 2026-12-01). The showcase academic-email accounts replace them | Phase 5 | Log in with the showcase accounts instead (password: ask Anik). Your other Gmail test account and `tes…@student.jnu.ac.bd` stay (D16) |
| "JnU IT Club" and its operator account (a Gmail account starting `she…`, probably Nabil's) are deleted (D14) | Phase 5 | Nabil tests with the showcase operator logins |
| New showcase accounts on the shared database (students with `@student.jnu.ac.bd` emails, one operator per club, one shared password) | Phase 5 | Use them for any manual check after the switch; the password is in the private accounts sheet (ask Anik) |
| Club logos and event banners uploaded through Django storage | Phase 5 | Lands in the Supabase bucket like normal uploads |

## 3. Decisions already made (2026-11-29)

- Keep it as simple as possible while showing every feature.
- Club verification by the admin (request 10) is **deferred**: every showcase club is created verified, and the demo does not show admin approval.
- "JnU IT Club" and "JnU Research Society" are to be **deleted** (Anik's decision). Tell Anik before Phase 5 if anything of yours depends on them.

## 4. Open questions for you

- Should `seed_demo_events` stay (used by your local stack) or be retired after the switch?
- Anything else on the shared database that must not be touched?
- `data/student_records_sample.csv` (imported by `bootstrap_local_demo`) has the real student IDs of Atik, Tahmida and Anik with other emails. If these were imported into the shared database, or test accounts were registered with them, they clash with the showcase records. Can they be removed in Phase 5, and are any real accounts using them?

## 5. Change log

- **2026-11-29:** Folder created. Phase 1 (placeholder text removed) is frontend only; see `WEEK_10_FINALIZATION_AND_DELIVERY.md` §5.3.
- **2026-11-29 (Phase 2):** New folder `backend/data/showcase/` with the demo dataset (6 clubs, 21 student records, 20 events and their activity); format in `frontend/docs/backend-handoff/showcase/PHASE_2_DATASET.md`. Showcase emails use `@student.jnu.ac.bd` and one shared password (ask Anik). The registration page now suggests batch = ID year − 4 (`B22…` → 18).
- **2026-11-29 (Phase 3):** Club logos (512×512 PNG) and event banners (1600×900 JPEG) in `backend/data/showcase/images/` (credits in `CREDITS.md`). They are uploaded through Django storage only when the seed runs (Phase 4 locally, Phase 5 on the shared database).
- **2026-12-01 (Phase 3, final version):** Banners are now free Unsplash photos (Unsplash License, photographers credited in `backend/data/showcase/images/CREDITS.md`) and the logos are clean flat designs. Folder is 4.5 MB. Still nothing uploaded.
- **2026-12-01 (Phase 4):** `seed_showcase` added with 6 tests (suite 418 passed). Usage and behaviour: `frontend/docs/backend-handoff/showcase/PHASE_4_SEED_COMMAND.md`. Tested on a local PostgreSQL only. New open question in §4 about `student_records_sample.csv`.
- **2026-12-01 (Phase 5 prepared):** Read-only check of the shared database (session forced read-only). Decisions D13–D16 (see the table in §2). `seed_showcase` gained `--skip-images`, a guard against saving images locally on a remote run, and `--remove-legacy` now also removes older accounts and records on showcase student IDs (suite 420 passed). To upload images, the run needs the Render storage settings (`USE_SUPABASE_STORAGE`, `SUPABASE_S3_*`, `SUPABASE_PUBLIC_MEDIA_DOMAIN`) in Anik's local `.env`; can you share them with him?
- **2026-12-01 (Phase 5 done):** Live load committed 16:40 (Dhaka). Removed and added: see `backend/FRONTEND_REQUIREMENTS.md` "Changes Made on the Shared Database" and `frontend/docs/backend-handoff/showcase/PHASE_5_LIVE_LOAD.md`. **Your `DEMO_RUNBOOK.md` and `LOCAL_TEST_STACK.md` still name the old `demo…@demo.jnuverse.test` / `club1@example.com` accounts for the live site;** those no longer exist there. Can we update them together (showcase accounts, password from Anik)? `seed_showcase.py` was made faster for remote runs (batched writes, keep-alives); 8 tests, suite 420 passed.
- **2026-12-01 (Phase 6, session 1):** Frontend fixes from the walkthrough; nothing in your files. The login and registration pages now turn a 429 into "Too many attempts. Please wait N seconds…" (your Week 10 request). Optional: expose `Retry-After` in CORS (`CORS_EXPOSE_HEADERS`) so the browser can read it directly; today the frontend reads the number from `detail`. `students.csv`: Anik has Sports and Environment interests now. Nabil's `frontend/docs/testing/MANUAL_TEST_SCRIPT.md` uses the showcase accounts.
- **2026-12-01 (Phase 6, club cover photo — edits your files):** Anik added a club cover photo (the Stitch club profile shows one; clubs had only a logo). Files: `apps/clubs/models.py`, `serializers.py`, `views.py`, `urls.py`, migration `0005_club_cover_image.py`, `config/images.py`, `config/settings.py` (`CLUB_COVER_MAX_BYTES`), `docs/api/openapi.yml` (+61 lines by hand, your style kept), new `tests/test_club_cover.py`; suite 431 passed. **Deploy order:** the migration must run on the shared database before Render serves the new code (Anik does this with his go-ahead). Details: `frontend/docs/backend-handoff/showcase/PHASE_6_CLUB_COVER.md`.
