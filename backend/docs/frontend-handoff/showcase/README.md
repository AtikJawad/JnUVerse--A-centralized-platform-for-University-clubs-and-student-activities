# Showcase Work — What the Backend Needs to Know

**To:** Atik Jawad (backend)  
**From:** Anik Khondokar  
**Started:** 2026-11-29  
**Status:** Phase 3 done (2026-11-29): data files and images in `backend/data/showcase/` only. None of your files changed; nothing loaded into any database or uploaded to storage.

---

## 1. Summary

For the final demo, Anik is replacing the "[DEMO]" data with realistic showcase data: the team as students, invented clubs with logos, events with banners, and every platform action done at least once (follows, memberships, registrations, attendance, ratings, notices, notifications, collaborations, reports), so all five analytical reports have real figures. Anik does both the frontend and the backend parts.

Details of each backend change Anik makes are in `frontend/docs/backend-handoff/showcase/`. This folder lists only what affects you.

## 2. What will affect you

| What | When | Effect on your work |
|---|---|---|
| New command `seed_showcase` (new file), data in `backend/data/showcase/`, one new test in `backend/tests/` | Phase 4 | None of your files edited. The test runs in your `pytest` suite |
| Old demo data removed from the shared database: every "[DEMO]" club, event and notice, the `demo…@demo.jnuverse.test` accounts, `DEMO0001–0005` student records, **"JnU IT Club" and "JnU Research Society"** (`club1@example.com`) | Phase 5, only with Anik's go-ahead | `DEMO_RUNBOOK.md` and `LOCAL_TEST_STACK.md` refer to these accounts; they will be updated together with you. `seed_demo_events` and `bootstrap_local_demo` keep working on local databases |
| New showcase accounts on the shared database (students with `@student.jnu.ac.bd` emails, one operator per club, one shared password) | Phase 5 | Use them for any manual check after the switch; the password is in the private accounts sheet (ask Anik) |
| Club logos and event banners uploaded through Django storage | Phase 5 | Lands in the Supabase bucket like normal uploads |

## 3. Decisions already made (2026-11-29)

- Keep it as simple as possible while showing every feature.
- Club verification by the admin (request 10) is **deferred**: every showcase club is created verified, and the demo does not show admin approval.
- "JnU IT Club" and "JnU Research Society" are to be **deleted** (Anik's decision). Tell Anik before Phase 5 if anything of yours depends on them.

## 4. Open questions for you

- Should `seed_demo_events` stay (used by your local stack) or be retired after the switch?
- Anything else on the shared database that must not be touched?

## 5. Change log

- **2026-11-29:** Folder created. Phase 1 (placeholder text removed) is frontend only; see `WEEK_10_FINALIZATION_AND_DELIVERY.md` §5.3.
- **2026-11-29 (Phase 2):** New folder `backend/data/showcase/` with the demo dataset (6 clubs, 21 student records, 20 events and their activity); format in `frontend/docs/backend-handoff/showcase/PHASE_2_DATASET.md`. Showcase emails use `@student.jnu.ac.bd` and one shared password (ask Anik). The registration page now suggests batch = ID year − 4 (`B22…` → 18).
- **2026-11-29 (Phase 3):** Club logos (512×512 PNG) and event banners (1600×900 JPEG) in `backend/data/showcase/images/` (credits in `CREDITS.md`). They are uploaded through Django storage only when the seed runs (Phase 4 locally, Phase 5 on the shared database).
- **2026-12-01 (Phase 3, final version):** Banners are now free Unsplash photos (Unsplash License, photographers credited in `backend/data/showcase/images/CREDITS.md`) and the logos are clean flat designs. Folder is 4.5 MB. Still nothing uploaded.
