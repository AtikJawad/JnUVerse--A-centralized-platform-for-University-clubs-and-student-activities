# Showcase Work — What the Backend Needs to Know

**To:** Atik Jawad (backend)  
**From:** Anik Khondokar  
**Started:** 2026-11-29  
**Status:** Phase 1 done (frontend only, no API change). No backend file changed yet.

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
