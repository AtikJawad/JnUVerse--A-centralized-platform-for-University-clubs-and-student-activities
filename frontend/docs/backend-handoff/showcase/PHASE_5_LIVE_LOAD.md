# Showcase Phase 5 — Live Load (Backend Handoff)

**Author:** Anik Khondokar · **Date:** 2026-12-01  
**Status:** **Done.** The live site (`https://jnuverse.vercel.app`, shared Supabase database) now shows only the showcase data.

---

## 1. What was run

From Anik's machine, with Anik's explicit go-ahead, `backend/.env` pointing at the shared database, and the Supabase storage keys added to it:

```
SHOWCASE_PASSWORD='…' caffeinate -i venv/bin/python manage.py seed_showcase --allow-remote --remove-legacy --dry-run
SHOWCASE_PASSWORD='…' caffeinate -i venv/bin/python manage.py seed_showcase --allow-remote --remove-legacy
```

- **The real run:** one transaction, committed 2026-12-01 16:40 (Dhaka), taking 3 minutes. `caffeinate` keeps the Mac awake.
- **An earlier attempt** the same day stalled when the database connection dropped, probably because the Mac slept. Nothing was saved, since the transaction was rolled back. Its 26 uploaded images were not linked to anything and were deleted afterwards.

## 2. What changed on the shared database

| Removed | Added |
|---|---|
| All `[DEMO]` data: 5 clubs, 19 events, 10 `@demo.jnuverse.test` accounts and their activity | 21 valid-student records, 19 student accounts, 6 club operators, 6 clubs, 20 events |
| "JnU IT Club" and "JnU Research Society" with their operator accounts (decisions D7 and D14) | 37 follows, 38 memberships, 128 registrations (58 attended), 44 ratings, 9 notices, 156 notifications, 4 collaborations, 4 reports |
| Gmail test accounts of Atik, Tahmida and Anik on B220305043/44/47, and the 3 matching sample records (D13) | 6 logos and 20 banners in the Supabase bucket |

Kept (D16): the second Atik Gmail account and `tes…@student.jnu.ac.bd`. Neither is linked to any club.

## 3. Command changes made for the live run

All in `seed_showcase.py` and its tests (8 tests; suite 420 passed). No other backend file changed.

- **`--remove-legacy`** also removes older accounts and valid-student records on showcase student IDs. Their emails are masked in the output.
- **`--skip-images`**, and a guard: a remote run refuses to save images on the local disk.
- **Faster over a slow link:** the work is batched (follows, memberships, registrations, ratings and the membership notifications are written in bulk). A full remote run makes 376 database calls instead of about 2,400, roughly 3 minutes instead of 15 at about 320 ms per call.
- **Fails instead of hanging:** TCP keep-alives on the database connection end a dropped connection in about a minute.
- **Progress lines** show the time of each step.

## 4. Verification (read-only, live site)

- **API:** `GET /api/clubs/` returns the 6 showcase clubs, with no `[DEMO]`; 6 of 6 logos open from Supabase. `GET /api/events/` returns 19 public events (the draft is hidden); 19 of 19 banners open.
- **Logins** work for Anik and the Robotics operator.
- **Dashboards:** Anik has 1 event to rate, 2 unread notifications, 1 pending request and 2 upcoming events. Robotics has 2 pending requests, 1 draft and 1 pending collaboration.
- **Reports:**
  - Robotics attendance 81.2 %, rating 4.6;
  - every club 80–90 % (all ≤ 100 %);
  - department participation and post-event ratings return figures;
  - Anik's activity: 6 registrations, 4 attended.
- **Suites:** `audit:api` 64/64 operations, `test:resilience` 9/9, `test:journeys` 26/26, `audit:roles` 120/120. The demo states were confirmed unchanged afterwards.

## 5. Frontend changes that go with it

- The test scripts now default to the showcase accounts: Anik, the Robotics operator, and the Debate operator as the "other" club. The password has no default (public repository), so set `DEMO_PASSWORD`.
- `OperatorCollaborations.jsx`: the `[DEMO]` prefix code is removed (item P12), and the club monogram skips "&" ("RA", not "R&").

## 6. Notes for the demo

- Dates are relative to the run: the ROS seminar is "happening now" for 3 hours after the run, and rating windows count from the run. Before the real demo, reload with `seed_showcase --fresh --allow-remote` about an hour before (Phase 7).
- Use the showcase accounts for any manual check; ask Anik for the password.
