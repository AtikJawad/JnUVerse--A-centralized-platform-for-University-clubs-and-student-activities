# Week 10 — Finalization, Production Verification & Course Delivery

**Focus:** Final UI fixes, regression testing on the deployed stack, frontend security review, demo preparation and final documentation  
**Status:** **In Progress — Showcase Phase 1 done (2026-11-29); Stage 1 next**  
**Assigned:** Anik Khondokar (Frontend MVP Coder), Atik Jawad (Backend MVP Coder) & Sheak Noor Muhammad Nabil (Tester); final documents with the full team  
**Plan Reference:** 10-Week Development Plan, Week 10: *Frontend: final UI fixes, regression testing and demo preparation. Backend: final tests, security checks, API documentation and deployment preparation. Deliverables: final ERD, UML diagrams, SRS, README, test report and demonstration build.*  
**Backend Reference:** `backend/docs/frontend-handoff/WEEK_10_FINALIZATION_AND_DELIVERY.md` (deployment requirements); open backend requests 7–9 in `backend/FRONTEND_REQUIREMENTS.md`.  
**Design Reference:** Google Stitch exports in `docs/ui/stitch-export/` and `jnuverse/DESIGN.md`.  
**Target:** December 2026  

---

## 1. Objectives

- Prove the **deployed** app works end to end (Vercel frontend + Render backend), not only the local setup.
- Close the frontend security and production checklist (dependencies, secrets, headers, token handling, build output).
- Finish the UI: a final pass of every screen against its Stitch design, page titles and remaining polish.
- Run a full regression, including the data-changing flows that Week 9 could not test read-only.
- Prepare a demo that works even if the free-tier server is slow.
- Deliver the frontend parts of the final documents (README, test report, user guide, input for the SRS, ERD and UML).

---

## 2. Scope & Exclusions

- **In Scope:**
  - Running the existing read-only suites against `https://jnuverse.vercel.app` and the Render API; timing the deployed pages.
  - `npm audit`, secret scan of tracked files and of the built bundle, security headers in `vercel.json`, review of token storage and unsafe HTML.
  - Screen-by-screen Stitch comparison (15 screen exports) and fixes; a page title for every route.
  - Final regression: all suites on both stacks and the manual script for data-changing flows.
  - Demo script, accounts sheet, pre-demo checklist and fallback plan.
  - Final `FRONTEND_README.md`, test report v2, user guide, frontend input for the SRS and final diagrams, Week 10 handoff for the backend.
- **Exclusions:**
  - New features or structural redesigns (code freeze apart from fixes).
  - Backend code changes (reported to Atik).
  - New dependencies unless a security fix requires an upgrade.

---

## 3. Implementation Stages & Progress

1. [ ] **Stage 1: Deployed Stack Verification (read-only)**
   - Run `audit:roles`, `test:resilience`, `test:journeys` and `audit:responsive` with `APP_URL=https://jnuverse.vercel.app` and `API_URL=https://jnuverse-a-centralized-platform-for.onrender.com`.
   - Compare the deployed API schema (`/api/schema/`) with `docs/api/openapi.yml`, then run `audit:api`.
   - Check CORS from the Vercel origin, deep links (Vercel SPA rewrite), HTTPS and cold-start behaviour (first request after a quiet period).
   - Time the signed-in pages on the deployed stack (Week 9 open item: 5–12 s locally). If they are still slow, find which API calls cost the most and report them to Atik.

2. [ ] **Stage 2: Frontend Security & Production Review**
   - `npm audit` (and upgrades only where a fix is needed and safe).
   - Secret scan: tracked files, git history of `.env*` and the built `dist/` (no tokens, no local URLs, no source maps unless intended).
   - Security headers in `vercel.json`: `Content-Security-Policy` (allowing Google Fonts, the Render API and Supabase Storage images), `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors` / `X-Frame-Options`, `Permissions-Policy`. Verify the app still loads fonts, images and the API.
   - Review the risks of keeping JWTs in `localStorage` and the protection against script injection: no `dangerouslySetInnerHTML`, user text rendered as text, external links use `rel="noopener"`. Remove debug `console.log`s.
   - Upload limits are enforced on the client as well as the server (logo 2 MB, banner 5 MB, image types).

3. [ ] **Stage 3: Final UI Fixes & Stitch Fidelity Pass**
   - Compare all 15 Stitch screen exports with the matching screens at 1440 and 375 px (side-by-side screenshots); list and fix remaining differences.
   - A page title for every route (`JnUVerse · Events`, …; WCAG 2.4.2) and a meta description.
   - Empty, error and loading states reviewed on every page; consistent wording.
   - Re-check focus visibility and colour contrast on the final screens.
   - *Started 2026-11-29:* placeholder text removed from every screen (showcase Phase 1, §8).

4. [ ] **Stage 4: Full Regression Testing**
   - All automated suites on the local stack and the deployed stack after Stages 2–3.
   - Execute `frontend/docs/testing/MANUAL_TEST_SCRIPT.md` with the tester on the backend's local test stack (data-changing flows: registration, interests, follow/join/leave, event registration, ratings, notices, approvals, banners, attendance, logos, collaborations, reports).
   - Record results and defects; fix frontend defects and report backend ones.

5. [ ] **Stage 5: Demo Preparation**
   - `frontend/docs/demo/DEMO_SCRIPT.md`: a 10–15 minute storyline (visitor → student → club operator → analytics) with the exact accounts, clicks and talking points.
   - Pre-demo checklist: re-seed demo data shortly before the demo, keep-alive on, warm the Render server, browser zoom and window size, logged-out start.
   - Fallback plan: local stack, plus screenshots or a recording if the network fails.
   - One full rehearsal on the deployed stack with timings.

6. [ ] **Stage 6: Final Documentation**
   - `FRONTEND_README.md` final: setup, environment, scripts, deployment, architecture, screen list, status matrix.
   - `frontend/docs/USER_GUIDE.md`: how students and club operators use each feature (short, with screenshots).
   - Integration test report v2 (Week 10 regression results); frontend input for the SRS (screens, UI and non-functional requirements that were met) and for the final ERD and UML diagrams (Week 9 validation).
   - Week 10 handoff for the backend and the final status in `backend/FRONTEND_REQUIREMENTS.md`.

7. [ ] **Stage 7: Demonstration Build & Sign-off**
   - Final gates (lint, build, all suites) on the release commit; verify that Vercel serves that commit.
   - 10-week traceability: each week's plan item → delivered screens / documents → verification.
   - Readiness classification and sign-off notes.

---

## 4. Carried-Over Items

| Item | From | Owner | Status |
|---|---|---|---|
| Manual QA of data-changing flows (Weeks 6–9 backlog) | Week 9 | Anik + Nabil | Open → Stage 4 |
| Student `attendance_rate` can exceed 100 % (request 7) | Week 9 | Atik | Open |
| Local test stack docs: demo password and macOS steps (requests 8–9) | Week 9 | Atik | Open (blocks Stage 4 on macOS) |
| Slow signed-in pages (5–12 s locally against the shared database) | Week 9 | Team | Open → Stage 1 measurement |
| UML diagram updates (`UML_DIAGRAM_VALIDATION.md`) | Week 9 | UML designer | Open → Stage 6 |
| `openapi.yml` regeneration (cosmetic tags, request 5) | Week 9 | Either developer | Open |

---

## 5. Test Environment Note

- **Deployed:** `https://jnuverse.vercel.app` (Vercel, deploys automatically from `main`) and `https://jnuverse-a-centralized-platform-for.onrender.com` (Render free tier), both on the shared Supabase database. Checked 2026-11-28: the frontend serves the Week 9 build (main chunk 255 kB), deep links return the app (SPA rewrite), HSTS is on, and the API answered in 1.2 s while warm.
- **Automated checks stay read-only** on the shared database (GET requests and logins).
- **Data-changing tests** run on the backend's local test stack (`backend/docs/LOCAL_TEST_STACK.md`).

---

## 6. Acceptance Criteria (Week 10)

- [ ] All read-only suites pass against the deployed stack; deployed page timings recorded.
- [ ] `npm audit` has no high or critical issues; no secrets in tracked files or the build; security headers set without breaking the app.
- [ ] Every Stitch screen compared and remaining differences fixed or recorded; every route has a page title.
- [ ] Full regression recorded, including the manual data-changing flows; frontend defects fixed.
- [ ] Demo script, checklist and fallback ready; one rehearsal done.
- [ ] Final README, user guide and test report v2 delivered; frontend input for the SRS and diagrams handed to the team.
- [ ] ESLint and Vite build pass on the release commit, and Vercel serves it.

---

## 7. Decisions & Questions for the Team

- **Demo date:** needed to schedule the re-seed (demo figures expire after about 7 days) and the rehearsal.
- **Manual regression machine:** the local stack needs PostgreSQL. Either install it on the frontend Mac (Homebrew) once requests 8–9 are fixed, or the tester runs the script on Windows. **Recommendation:** the tester runs it on Windows, where the guide already works; Anik fixes the defects.
- **Content-Security-Policy:** a strict CSP can break fonts or images if a source is missed. **Recommendation:** start with the sources the app really uses, verify on a Vercel preview, then promote.
- **Release tag:** whether to tag the final commit (for example `v1.0.0`) and create a GitHub release. This is visible to everyone, so it needs the team's approval.
- **SRS, ERD and UML owners:** the frontend provides its sections and the validation results; the team decides who edits the final documents.

---

## 8. Showcase Preparation (alongside Stages 3–5)

Anik asked to try every screen himself, remove all placeholder text, and fill the platform with realistic data (team members as students, clubs with logos, events with banners, every action already done once). The detailed plan is private in `docs/showcase/` (git-ignored: it holds team names and student IDs). It has 7 phases: placeholder text → dataset design → images → `seed_showcase` command → live load → screen walkthrough → reset and demo. Anik does both the frontend and backend parts of this work. Handoff folders: `frontend/docs/backend-handoff/showcase/` (each backend change Anik makes) and `backend/docs/frontend-handoff/showcase/` (what Atik needs to know).

### 8.1 Phase 1: Placeholder Text Removed (2026-11-29)

**What changed (21 files, frontend only, no API change):**
- **Invented figures removed:** "4,200+ Enrolled Students", "40+ Campus Guilds", "40+ Registered Societies", "100% Council Synchronized", "30+ Active Clubs". Club counts are now live from `GET /api/clubs/` (`hooks/useClubCount.js`, one request per page load; hidden while loading).
- **Invented claims removed:** "synced with departmental councils", "verified against registrar records", "Registrar Sync Live", "Chartered by Jagannath University Proctorial & Student Guild Board", "Applications for Fall 2025 … open until November 30", "arrive 15 minutes … valid student ID", links to "Campus Guidelines", "Privacy Standards" and "Governance Standards" that do not exist (now plain confirmations).
- **Made-up names removed:** decorative tiles named real JnU organisations ("JnU Debating Society", "JnU Photographic Society") or invented ones ("IT Society", "Rover Scout", "Cultural Wing"). They now show categories; the dashboard hero tiles show the live number of clubs per interest.
- **Fake data on cards removed:** member initials "RA / SN / TK" with "+109" (fallback 112), department badges ("Faculty of Science", "Arts & Law"; clubs have no department), "Chartered" / "Official Wing" badges (now "Verified" from `is_verified`).
- **Footers:** "© 2026 Jagannath University (JnU). All rights reserved." → "© 2026 JnUVerse · A student project for Jagannath University" on 9 pages; developer labels "Week 2 Auth Live", "Club Gateway Live" removed.
- **Bugs found and fixed:** Explore Clubs put most clubs under Technology (`includes("it")` matched "committee", "competition"). Category now comes from the club's interests, then whole words, and the filter pills use the same result. "Recently Chartered" sort compared UUIDs (did nothing); now "Newest" by `created_at`. "1 followers" plural.
- **Wording:** "Chartered", "Guild", "Registrar", "official dispatch", "Single-Club Registry", "Student Viewport", "Strict Single-Dimension Governance" → plain words.

**Verification:** visible text of all 32 screens (visitor, student, operator) captured in headless Chrome and searched: no invented figures or claims left. `npm run lint` 0 problems; `npm run build` passes (main chunk 255 kB); `npm run audit:api` 64/64; `npm run test:journeys` 26/26; `npm run test:resilience` 9/9. Read-only on the shared database (GET requests and logins only).

**Backend check (2026-11-29):** request 7 verified — demo1 `attendance_rate` is 100.0 % on the local and the deployed API (was 116.7 %).

**Finding for the team:** club verification by the university admin is **not implemented**. A club registered through `/register/club` is active and listed at once (`is_verified` is always `true`). The proposal (§5.5) requires apply → admin approves or rejects → only approved clubs operate. Recorded as backend request 10. **Decision (Anik, 2026-11-29): deferred**; the demo uses only verified clubs.

**Remaining "[DEMO]" text** is in the shared database, not the code; it goes when the showcase data replaces it (Phase 5).

### 8.2 Phase 2: Showcase Dataset (2026-11-29)

- **Decisions (Anik):** team members are batch 18 with their proposal IDs; invented students batches 19–21 (real ID format, rolls 901–999); emails `firstname.lastname.b<batch>@student.jnu.ac.bd`; one shared password (not in git); invented clubs; designed graphic banners; data files committed; as simple as possible with every feature.
- **Data files:** `backend/data/showcase/` — 6 clubs, 21 student records (19 accounts, 2 left for live registration), 20 events (ended, rating window open, happening now, almost full, full, unlimited, cancelled, draft), 37 follows, 38 memberships, 128 registrations, 44 ratings, 9 notices (every audience), 4 collaborations (every status), 4 reports (every status). Handoff: `frontend/docs/backend-handoff/showcase/PHASE_2_DATASET.md`.
- **Checked by script:** 0 errors (references, departments, interests, ID/batch, email format, capacity, attendance after start, ratings by registered attendees after the end, no duplicates).
- **Frontend fix:** the registration page suggested batch 22 for `B22…` IDs; JnU batch is the ID year − 4, so it now fills 18 (and 21 for `B25…`), starts empty and asks for a batch if left empty. Tested in headless Chrome; `eslint` 0, build passes.
- **Reviewed** by Anik and committed (`7135746`).

### 8.3 Phase 3: Club Logos and Event Banners (2026-11-29 to 2026-12-01)

- **What:** 6 club logos (512×512 PNG) and 20 event banners (1600×900 JPEG, 16:9).
- **How we got here:** version 1 (icons on gradients) and version 2 (cartoon illustrations) were not liked. **Version 3 (Anik, 2026-12-01): real photos from the internet** for the banners and clean simple logos.
- **Banners:** one free photo per event from Unsplash, under the Unsplash License (free use, no attribution required; photographers credited anyway). Only free `images.unsplash.com` photos, no paid Unsplash+.
  - Examples: an Arduino Uno, a robot on a competition mat, a speaker before a crowd, performers silhouetted against a red curtain, warm fairy lights for the Cultural Night, a badminton smash, volunteers with rubbish bags.
  - The people shown are not JnU students; `CREDITS.md` says so.
- **Banners carry no text of ours**, because the app draws the title, club and venue over them (dark tint on the event page, white tint on cards).
- **Logos:** a flat club colour, a white ring, one white icon (Material Symbols, Apache 2.0) and the short name (Plus Jakarta Sans, OFL).
- **Credits:** `backend/data/showcase/images/CREDITS.md` gives each banner's file, event, photographer and Unsplash link.
- **Made by** `frontend/scripts/showcase-images.mjs`: it downloads each photo already cropped by Unsplash's image service, and draws the logos in headless Chrome. The folder is 4.5 MB and is committed.
- **Checked:** 26 files, all within limits (logos under 30 KB of 2 MB, banners under 470 KB of 5 MB, all exactly 1600×900). Every photo was looked at: at Anik's request the Cultural Night close-up portrait became warm fairy lights at night and the ROS Seminar photo became a robot arm alone, and a professional national-team cricket photo replaced with a neutral pitch. `eslint` is clean.
- **Approved** by Anik and committed (`dbe72e4`). Handoff: `frontend/docs/backend-handoff/showcase/PHASE_3_IMAGES.md`.

### 8.4 Phase 4: `seed_showcase` Command, Tested Locally (2026-12-01)

- **New backend files only:** `apps/accounts/management/commands/seed_showcase.py` and `tests/test_seed_showcase.py`. No model, endpoint or existing file changed.
- **What it does:** loads the whole showcase dataset in one transaction, with dates relative to the run and history back-dated over about three months. Notifications are made by the API's own notification services.
  - `--fresh` resets and reloads in one step (for rehearsals and demo day).
  - `--reset` removes only the listed showcase accounts and what points at them.
  - `--remove-legacy` also removes the `[DEMO]` data and the two test clubs.
  - `--dry-run` saves nothing.
  - A remote database needs `--allow-remote`.
  - A preflight check stops before any change if the data clashes with non-showcase records.
  - The password comes from `SHOWCASE_PASSWORD` and is never printed.
- **Local test setup:** PostgreSQL 16 (Homebrew, started only when needed), `backend/venv`, databases `jnuverse` and `jnuverse_local`.
- **Results:**
  - Backend suite 412 → **418 passed**.
  - The local load matches the Phase 2 design exactly; a re-run and `--fresh` add nothing.
  - All five reports return figures, with attendance 80–90 % per club.
  - `test:journeys` **26/26** and `audit:roles` **120/120** with showcase accounts (through environment variables).
  - Logos, photos and the Full, 1-seat-left, Cancelled and Ongoing states show in the app.
- **Found:**
  - A backend left running on port 8000 used the **shared** database (plain `runserver`); it was not touched, and the trial used ports 8001/5174. When the backend runs on another port, `PUBLIC_BASE_URL` must match, or images do not load.
  - Atik's `student_records_sample.csv` holds three team members' real student IDs with other emails, which may clash on the shared database. This is checked read-only at the start of Phase 5.
- **Approved** and committed (`1afeac7`). Handoff: `frontend/docs/backend-handoff/showcase/PHASE_4_SEED_COMMAND.md`.

### 8.5 Phase 5: Showcase Loaded onto the Live Site (2026-12-01)

- **Before writing:**
  - Read-only API snapshot, and a read-only database check (session forced read-only).
  - It found Gmail test accounts of three team members on their real student IDs, and that JnU IT Club belonged to a Gmail account.
  - Anik's decisions D13–D16: delete those accounts and their sample records; delete the test club and its operator; upload images through the Supabase keys added to his local `.env`; keep the other test accounts.
- **Command extended** (8 tests, backend 420 passed): older-account clean-up in `--remove-legacy`, `--skip-images`, a guard against saving images locally on a remote run. Rehearsed on a local copy shaped like the live site.
- **First live attempt stalled** when the database connection dropped during the run (the Mac probably slept). The transaction rolled back, so nothing changed.
- **The fix:** batched writes (376 database calls instead of about 2,400 at about 320 ms each), connection keep-alives, progress lines, and `caffeinate` to keep the Mac awake.
- **Live load:** dry run 2.5 min, then the real run in 3 min (committed 16:40 Dhaka). The 26 unused uploads from the stalled attempt were deleted.
- **Live checks:**
  - 6 clubs, 6/6 logos; 19 public events, 19/19 banners;
  - logins and all five reports work;
  - `audit:api` 64/64, `test:resilience` 9/9, `test:journeys` 26/26, `audit:roles` 120/120.
- **Frontend:** the test scripts default to the showcase accounts (password only through `DEMO_PASSWORD`); the `[DEMO]` prefix code was removed (P12) and the "R&" monogram fixed.
- **Still to update:** Atik's `DEMO_RUNBOOK.md` and `LOCAL_TEST_STACK.md`, which still name the old live accounts (Nabil's script was updated in Phase 6).

### 8.6 Phase 6: Screen Walkthrough, Session 1 (2026-12-01)

- **Automated pass on the live site,** with the showcase data (read-only):
  - screenshots of all 30 screens at 375 and 1440 px for visitor, student and operator;
  - the full text of 37 screens after they finished loading;
  - the responsive audit.
- **Fixed** (21 findings; checked on the local copy):
  - **Club page:** visitors and students saw the operator's management layout ("Club Status… your club…", "Student View / Live preview"); it now shows only to the club's own operator. Its category badge said "Cultural & Arts" for Robotics ("art" inside "start"). Club categories, icons and colours now come from the club's interests through one shared helper, `utils/clubCategory.js`, used by four pages.
  - **Event page:**
    - "1 seats left" now reads "1 seat left";
    - cancelled and ended events no longer offer "Log in to register" or show seats left;
    - the registered-student message fits the event's state;
    - the rating card is in plain words.
  - **Explore Events:**
    - the photos show clearly, with a dark fade and a white club name;
    - "All" lists ongoing first, then the soonest upcoming, then cancelled, then past.
  - **Invented claims removed:** "…protected under Jagannath University privacy standards", "…per university security policy". "Total Attendees" (which counted registrations) is now "Total Registrations".
  - **Errors:** the rate limit says "Too many attempts. Please wait N seconds and try again." (Atik's Week 10 request). The offline message no longer shows the server address.
  - **Forms:** the login hint is clearer; on registration the department must be chosen (no silent CSE) and the confirmation box starts unticked.
  - **Phone:** the header buttons stay on one line; tap targets on four pages are at least 24 px.
  - **Data:** Anik gets the Sports and Environment interests, so his dashboard suggests two clubs (live after the Phase 7 reload).
- **Checks** (local copy with the showcase data):
  - `npm run lint` 0 problems, build passes;
  - `test:journeys` 26/26, `audit:roles` 120/120, `test:resilience` 9/9, `audit:api` 64/64;
  - `audit:responsive` 60 screens with 0 findings after the tap-target fix.
- **Visitor home page** (found by Anik): a visitor opening the site landed on the login page and could not reach the public pages. Visitors now get a **public home page at `/`**:
  - built from the Stitch dashboard hero;
  - live numbers of clubs and upcoming events;
  - the 3 most-followed clubs;
  - the next events with photos, happening-now first;
  - three "how it works" steps and the club-operator call to action.

  Logged-in users still get their dashboard there. The login and registration pages gained "Just looking? Browse clubs and events". The hero's category tiles became a shared component (`components/HeroTiles.jsx`), and `audit:responsive` now covers `/` for visitors (20 visitor screens, 0 findings).
- **Club cover photo** (found by Anik; he chose the real feature):
  - **Backend:** `Club.cover_image`, migration `clubs 0005`, `PUT`/`DELETE /api/clubs/{slug}/cover/`, `cover` in the club API, 8 tests (suite 431), spec +61 lines.
  - **Frontend:** the cover shows on the club card, the Explore Clubs featured panel and the home page cards; upload, replace and remove in Edit Profile ("3:1 recommended").
  - **Showcase:** 6 free Unsplash covers (credits in `CREDITS.md`).
  - **Checks:** `audit:api` 66/66 operations, journeys 26/26, roles 120/120, resilience 9/9, responsive 62 screens with 0 findings.
- **Anik's screen-by-screen walkthrough, screen 1: student registration** (Stitch design compared side by side; font sizes measured on all 4 sign-in/registration pages and consistent):
  - **Layout:** form on the left and picture on the right (as Stitch and Login).
  - **Header:** "Back to home" on all 4 pages, and the same logo everywhere.
  - **Form help:** batch example "e.g. 18"; password rules shown on both registration pages ("At least 8 characters, not all numbers and not a common password").
  - **Consistency:** link lines under the form are the same size on all 4 pages.
  - **Eye button:** it is now centred in every password field. On Register it sat 8 px low and had only 16 px of room for typed text; on all pages the icon font pushed the glyph about 4 px high. Fixed once in `components/Input.jsx`.
- **Walkthrough screen 2: login.**
  - **One login page for students and club operators:** the backend already had one login, and the dashboard follows the role. `/operator/login` forwards to `/login`, and `OperatorLogin.jsx` was removed.
  - **Messages and options:** a friendlier wrong-password message; "Remember me on this device" (Stitch). Unticked keeps the session until the browser closes (sessionStorage), ticked stays signed in (localStorage), via `services/tokenStore.js`. The picture heading now reads "Welcome back to campus".
  - **No page jump:** the rotating picture messages share one spot on login and both registration pages. The card height had changed by 20 px and moved the whole page.
  - **Placeholders:** clearer examples, and all fit at 375–1440 px. The registration forms now get half the width, and the two-field rows stack at 1024 px. All placeholders in the app are readable: contrast 2.0:1 became 5.3:1. The department select is muted until chosen.
  - **Tests:** journeys, resilience and the responsive audit are updated for the single login.
- **Walkthrough screen 3: club registration** (Stitch compared side by side; font sizes match the other sign-in pages):
  - **Layout:** form on the left and picture on the right, as Stitch, Register and Login.
  - **Wording:** title "Register your club." and button "Register club", matching the "Register your club" links that lead here.
  - **After registering:** the developer-style "Club: … | Slug: …" box is gone. The card says "Sign in with <email> to add your logo, cover photo and interests", and Sign in opens `/login` with the email filled in.
  - **Unticked box:** the message now shows under the checkbox on both registration pages. Before, it appeared at the top of the form, so on a phone the button seemed to do nothing.
  - **Picture badges:** Anik did not want the "6 Clubs on JnUVerse" count. Both registration pages now show what the account gives: "Events · Members · Notices" for clubs and "Clubs · Events · Notices" for students.
  - **Also fixed:** a lint error from screen 2 (an unescaped apostrophe in `Login.jsx`).
  - **Checks:** lint and build; journeys 26/26 and the responsive audit for visitors (36 screens, 0 findings), both on the local stack.
- **Walkthrough screen 5: public home page** (screen 4, operator login, was dropped with the single login):
  - **No counts** (Anik): the "6 clubs / 7 upcoming events / 100%" tiles became three pills saying what a visitor can do. The side category tiles show short examples instead of "1 club", on the home page and the student dashboard.
  - **Calmer hero:** the soft lavender gradient and glows of the registration picture cards; a bigger heading in two balanced lines; side tiles the same width with no zig-zag. On a phone, the top label's dot now sits beside the text.
  - **Less crowded:** removed the "Step 1–3" block (it repeated the hero) and the extra "Already have an account? Sign in" line. Club cards show only the first sentence of the description. More space between blocks (56 to 80 px).
  - **How JnUVerse works** (Anik): two cards at the end. **For students:** create an account, pick interests, follow or join clubs, register for events and rate them ("Join as a student"). **For club operators:** register the club, add logo, cover and interests, approve members and publish events, send notices, mark attendance and see results ("Register your club" / "Sign in"). It replaces the "Running a club at JnU?" strip, which said the same as the operator card.
  - **Navbar:** visitors no longer see a "Student Portal" pill; students and operators still do.
  - **Hover on every button** (Anik): a real-mouse check hovered each button and link and compared its styles. Fixed: the highlighted navbar tab (no hover; now darker with a shadow, on every page), the hero "Join JnUVerse" and the guide's "Sign in" (almost invisible; now lift 2 px, shadow and blue text), and the message dots on Login and both registration pages. Result: home 19/19, login 10/10, register 11/11, register club 11/11.
  - **Checks:** lint and build; journeys 26/26; responsive audit for visitors and students (36 + 36 screens, 0 findings), on the local stack.
- **Walkthrough screen 6: Explore Clubs** (filters, sort and search tested: all correct; a visitor who taps Follow is sent to login):
  - **Hero tiles:** the floating tiles overlapped on a phone, and "Research" and "Film & Media" had no club. Now the home page's 6 category tiles in two neat columns, on wide screens only.
  - **Cards:** the "@robotics-automation-club" handle ran past the card (and off a phone screen); handles are removed. No "Verified" badge: every club gets it automatically, so it said nothing.
  - **No numbers** (as on the home page): the "6 Clubs" badge and the featured club's "Club at a glance" box are gone; the featured club keeps its follower line.
  - **Readability:** the featured description sits on a stronger fade of the cover photo (on a phone the whole photo is faded).
  - **Phone:** the category chips wrap onto two lines instead of running off the side.
  - **Hover:** 36/36, after fixing the selected chip and the faint "Sign In" in the club strip.
  - **Still to do:** "Verified" badges also appear on the club page, Explore Events, the student dashboard and Collaborations; they come up in those screens.
  - **Checks:** lint and build; journeys 26/26; responsive visitor and student 72 screens, 0 findings.
- **Walkthrough screen 7: club page** (a visitor's Follow and Request Membership send them to login, as expected):
  - **Removed:** four "Verified" marks, the "@handle" (club card and partner cards) and "Affiliation: Jagannath University" (the same for every club). The top label now shows the club's category.
  - **No repeats:** the description and contact email appeared twice. They now appear only in "About this club"; the club card keeps the cover, logo, name, members, followers and the two buttons. While the operator edits, the card still previews the new description and contact.
  - **Upcoming events:** a new section with the club's next 3 events (happening now first), each linking to its event page; "No upcoming events right now." when there are none.
  - **Phone:** the club card with Follow and Request Membership comes first instead of last. It stays sticky on desktop only, so it can't float over the page on a phone.
  - **Small fixes:** "Society" became "club" ("About this club", "Follow club"); a friendly message for an unknown club; no refresh button on Partner Clubs.
  - **Livelier cards** (Anik: About and Notice Board looked too ordinary):
    - **About this club:** a soft wash of the club's colour with a faded club icon as a watermark (Anik did not want a top border); the first sentence as a large lead line; interests as coloured chips with icons; an "Email the club" button.
    - **Notice Board:** a timeline with a calendar-style date block per notice ("22 / OCT"), the audience pill, "2 weeks ago", and "Read more" for long notices (tested with a temporary local notice, then deleted).
  - **Checks:** lint and build; journeys 26/26; responsive visitor and student 72 screens, 0 findings; operator 48 screens, 1 finding on `/operator/members` at 1024 px (not touched here; for screen 21); hover 13/13; operator edit preview checked.
- **Walkthrough screen 8: Events** (tabs, search and pagination tested; Anik kept the card layout):
  - **Seats in plain words:** "28 seats left (4/32)" became "28 of 32 seats left"; full events "Full · 12 registered"; no limit "No seat limit"; ended events "6 registered" (they used to show seats left); cancelled events show no seats line.
  - **Times:** no "BST" (often read as British Summer Time; all times are Dhaka time) and "1:00 PM" instead of "01:00 PM".
  - **Cancelled badge:** solid red with white text (it was red text on a pale pill over the photo).
  - **Whole card clickable:** clicking anywhere on a card opens the event; the card lifts on hover.
  - **No count:** the "Showing 12 of 19 campus events" line is gone; the search hint shows only while searching.
  - **Ongoing tab:** when nothing is running, "Nothing is happening right now" with "See upcoming events" (instead of a generic "No campus events found").
  - **Hover:** 25/25 (fixed the selected tab).
  - **Checks:** lint and build; journeys 26/26; responsive visitor and student 72 screens, 0 findings.
- **Walkthrough screen 9: event page** (open, full, cancelled and ended events checked as a visitor, a student and an operator; the Stitch `student_event_feedback` export has no image, only text):
  - **Said once:** the club name appeared 3 times, the place 3 times, the date and seats twice. Now the top has the club (linked to its page), status, title and one "date · time · place" line; the photo has nothing written on it; the bottom "Organized by" card is gone.
  - **Registration card:** only seats and the action. "28 of 32 seats left" with a bar, "Full", "No seat limit"; "6 students registered" once ended; just the message when cancelled. On a phone it comes right after the photo (it was at the very bottom).
  - **Plain words:** "STUDENT RSVP & LOGISTICS / Event Schedule & Access" → "Registration"; "ATTENDEE CONSENSUS / Event Rating Summary" → "Ratings"; "verified attendee ratings" → "students who attended"; "Back to Events Discovery" → "All events"; no "BST"; "Rating closed".
  - **Bug fixed:** a 4.5 average showed five full stars; read-only stars now fill part of a star (shared `StarRating` component).
  - **Cancelled badge:** solid red, as on the Events page.
  - **Fuller Registration card** (Anik: it looked empty): a countdown chip ("Starts in 2 days" / "Happening now" / "Ended 4 days ago" / "Cancelled"); date, time and length ("3 hours") and the place; "Free · open to all JnU students. Registration closes when the event starts." (both checked against the backend); **Add to calendar** downloads an `.ics` file (checked: 3:00 PM Dhaka is written as 09:00 UTC, so calendars show the right time).
  - **Checks:** lint and build; journeys 26/26 (register, cancel, rate); responsive visitor and student 72 screens, 0 findings; hover 12/12.
- **Walkthrough screen 10: Not Found** (any unknown address):
  - **Buttons:** "Back to home" (the dashboard when signed in) plus "Explore clubs" and "Events", instead of "Explore clubs" and "Log in" (Sign In is in the navbar).
  - **Words:** "We couldn't find that page." and "The link may be old or mistyped. Here's where you can go instead:".
  - **Hover and footer:** the faint "Explore clubs" hover now lifts like the other pages (9/9); the page has the same footer as Home.
  - **Checks:** lint and build; resilience 9/9 (updated for the new heading); responsive visitor 36 screens, 0 findings. Nabil's step 1.3 updated.
- **Walkthrough screen 11: student dashboard** (signed in as Anik):
  - **Hero:** personal and calm, in the home page style: "Welcome back, Anik." with a "Batch 18 · CSE" chip, "Your events, clubs and notices, all in one place.", Explore clubs / My Clubs. The old long pill ("Welcome back, Anik (Batch 18 • Computer Science and Engineering (CSE))") wrapped badly. Anik: the hero was too short → now as tall as the home hero, with **personal shortcut pills**: "Next: Annual Cultural Night · Mon, Dec 21" (or "Find an event to join"), "2 events to rate", "1 join request pending", "2 new notifications"; each opens its place and is hidden when there is nothing to show.
  - **Order:** most useful first: your next events → rate your recent events → your communities → suggestions.
  - **Your communities redesigned:** cover-photo cards like the home page, with a status chip (Member, Request pending, Following) and the club's next event ("Next: Robo Soccer Challenge · Mon, Dec 7"); the whole card opens the club.
  - **Consistency:** no "Verified" or "@handle" on suggestion cards; plain words ("4 Active Subscriptions" and "campus radar" removed, "View Society Profile" → card link, "Approved Member" → "Member"); "6:00 PM" times; footer.
  - **Phone:** "Tap a star" sits under the stars instead of wrapping beside them.
  - **Checks:** lint and build; journeys 26/26; responsive student 36 screens, 0 findings; hover 40/40 (signed in; `walkthrough/hover-check.mjs` now accepts `LOGIN`).
- **Walkthrough screen 12: profile and interests** (Anik kept the account details layout):
  - **Profile picture** (Anik's request): 12 cartoon students drawn as SVG (6 male, 6 female incl. two with hijab; previews approved after one redraw in a more animated style). Students pick one on `/profile` (or keep their initials). It shows in the navbar (students: picture only, the name and batch were removed), the dashboard hero, the profile and the operator's Members page.
  - **Profile edit** (Anik's request): a short bio ("About me", 160 characters) and **Change password** (current + new twice, same rules as registration). Name, student ID, department, batch and email stay locked (verified JnU records).
  - **Backend (made by Anik, handoff `frontend/docs/backend-handoff/showcase/PHASE_6_PROFILE_EDIT.md`):** `StudentProfile.avatar` and `bio` (migration `accounts 0003`), `PATCH /api/auth/me/`, `POST /api/auth/me/password/` (rate limited), `avatar` on member lists; 21 new tests, suite 452; OpenAPI spec updated. With Anik's go-ahead: migration run on the shared database before the push, and the 19 showcase students got pictures (`students.csv` → `avatar`; `seed_showcase` sets them and keeps a student's own choice).
  - **Interests:** an icon on every chip (shared with the club page), "You have unsaved changes." while not saved, a full-width Save on a phone.
  - **Also:** hover on every button (selected chips, navbar picture, Back to Dashboard, campus activity), site footer.
  - **Checks:** lint and build; journeys 26/26 (the profile check now ignores chip icons); `audit:api` every spec operation called; responsive student and operator, 0 findings.
- **Walkthrough screen 13: club page as a student** (follow, unfollow, request, withdraw, leave and report tested as Anik; the report form checks "Choose a reason."):
  - **"Are you sure?" popups** (Anik also asked for one on unfollow): a JnUVerse-styled `ConfirmDialog` for Unfollow, Withdraw request and Leave club, each with its own words. It replaces the browser's plain confirm box, which used one message for both. Explore Clubs asks before unfollowing too.
  - **Unfollow on hover:** the "Following" button turns red and reads "Unfollow" (Anik kept this button as it is).
  - **Modern popup and toasts** (Anik): the confirm popup is a centred card that pops in over a blurred backdrop (a bottom sheet on a phone), with the club's logo and an action badge and two full-width buttons. Follow, unfollow, request, withdraw and leave show a new toast: club logo with a status badge, a bold title ("You're following Sports Club") and a short line, a close button and a 4-second countdown; it closes itself. Explore Clubs uses the same toasts.
  - **Clear messages:** "Request sent. Sports Club will review it." (was "…submitted to the executive committee!"), "Your request was withdrawn." / "You left Robotics & Automation Club." (was "Your membership status with this society has been updated.").
  - **Same words as the dashboard:** "Member", "Request pending", "Withdraw request".
  - **Checks:** lint and build; journeys 26/26; responsive student 36 screens, 0 findings; hover 19/19. Nabil's steps 3.2, 3.3, 3.3b and 3.6 updated.
- **Walkthrough screen 14: event page as a student** (register, cancel, rate and report tested as Anik on the local stack):
  - **Modern popups** (Anik's choice): Register ("Confirm Event Registration", with the date, time and place box) and Cancel ("Cancel Your Registration?") now use the same modern popup as unfollow: the event photo with a badge, centred text, two full-width buttons, a bottom sheet on a phone. The text stays as it was; the buttons now say "Register" and "Cancel registration" (Anik dropped "RSVP": the site says register everywhere else; the operator pages' "RSVP" wording is for screens 22 and 24).
  - **Not chosen:** toasts instead of the green bar, and the rating card wording.
  - **Checks:** lint and build; journeys 26/26 (register, cancel, rate); responsive student 36 screens, 0 findings; hover on the event page.
- **Walkthrough screen 15: My Clubs** (tested as Anik: request → withdraw, leave popup, unfollow):
  - **Hero banner with animation** (Anik's request): the home page's soft lavender style with the text centred and 13 club-type icons floating behind it across the whole banner, fainter near the text; on a phone only two faint corner icons stay. (A first version with the student's own club logos was replaced at Anik's request.) Anik: the icons now follow the mouse: near the cursor they are drawn toward it and grow slightly, and glide back when it leaves (tested with a real mouse: the nearest icon moved 30 px toward it and back to 0).
  - **Useful second button:** "Details" opened the same page as "View Club"; it is now the membership action: **Leave club**, **Withdraw request** or **Request to join**.
  - **Popups and toasts:** unfollow (as promised at screen 13), leave and withdraw ask first; every action shows the modern toast; errors no longer use the browser's `alert()`.
  - **Consistency:** no "Verified" or "@handle"; "Member", "Request pending", "Memberships"; site footer; hover on every button (27/27, incl. the selected tab).
  - **Checks:** lint and build; journeys 26/26; responsive student 36 screens, 0 findings. Nabil's step 3.6b added.
- **Walkthrough screen 16: Notifications** (page and bell dropdown):
  - **Grouped by date** like Stitch: Today, This week, Earlier.
  - **Short times:** "3d ago" this week, "Nov 26" after (it showed "Nov 26, 2026 • 09:31 PM BST"); the exact time on hover, without "BST".
  - **Where it opens:** "View notice →", "View event →" or "View My Clubs →" under each (clicking opens the club notice or the event, checked).
  - **Club on its own line:** "Robotics & Automation Club: CSE students: ROS seminar starts soon" became a small club line plus the title, on the page and in the bell, so titles are no longer cut off. Helpers in `utils/notificationText.js`.
  - **Checks:** lint and build; journeys 26/26; responsive student 36 screens, 0 findings; hover 26/26 (fixed the selected tab).
- **Walkthrough 6b: Explore Clubs as a student** (Anik asked for it before the operator pages; screen 6 was the visitor view):
  - **Hero:** checked the height: 244 px of text without a banner, against 498 px for My Clubs and 558 px for the dashboard. It is now a lavender banner (about 430 px on desktop) with the category tiles inside, drawn toward the mouse like the My Clubs icons (one shared hook).
  - **Picked for you:** the featured club for a student is one they don't follow or belong to that shares their interests (Anik saw Robotics, a club he is already in; now Green Earth Club, "Shares your interests: Environment").
  - **New:** a Show switch (All / Following / My clubs) and a "Matches your interests" tag on cards.
  - **Real "Request to join"** on the featured club (popup, toast, then "Request pending"); it used to only open the club page.
  - **Same words:** "Member", amber "Request pending", "View club". The "Running a club at JnU?" strip is hidden for signed-in users; site footer. Fixed a made-up description shown when a featured club has none.
  - **Checks:** lint and build; journeys 26/26; responsive student, visitor and operator 0 findings; hover 40/40 (student), 36/36 (visitor), My Clubs 27/27; magnetic tiles and My Clubs icons tested with a real mouse; request sent and withdrawn (local data restored).
- **Walkthrough screen 19: Operator dashboard** (tested as the Robotics operator):
  - **Hero banner** like the student dashboard, with a **"Club life" ribbon** (Anik did not like the first orbit animation): the club's real items (next events, latest notices, recently rated events, mixed) drift sideways in a frosted-glass lane at the bottom of the banner, at a calm reading pace, with titles on up to two lines; it pauses on hover. The club logo floats gently over a soft breathing glow. Both stand still for reduced motion; the club's cover photo is faded behind, "Welcome back, Robotics & Automation Club.", View public page / Edit profile, and to-do pills (2 requests to review, 1 collaboration to answer, next event, 1 draft not published).
  - **Four modern stat cards** (Members, Followers, Upcoming events, Club rating) instead of six thin tiles; the two to-dos moved into the hero pills.
  - **Requests:** avatars, Approve, and Reject now asks first; results use the modern toast instead of the black bar.
  - **Bottom:** Quick actions as four colourful tiles; the public snapshot as a mini club card with the cover photo.
  - **Fixes:** no "Verified" badge or "@handle"; plain words ("Followers", "20 new registrations this week", "★ 4.0 from 1 rating"); event names wrap on a phone; "Create a new event" fills a short list; footer. "Edit profile" now opens the club page with the edit form open (it used to need a second click).
  - **Side navbar** (Anik: the top bar was too crowded): the operator top bar now has only Overview, Explore Clubs and Events; Members, Manage events, Notices, Collaborations and Analytics moved to a side navbar on the left. It collapses to an icon rail (names on hover) and remembers the choice; between 1024 and 1279 px it is always the rail (the full bar made Members and Notices overflow there). On a phone the menu button opens it as a drawer. Every operator page moves right to make room without changing the pages. Its top is a "Club tools / Manage your club" title (Anik: not the club logo). The club logo at the top right now has a round, centred hover (it was a lopsided pill).
  - **Hand-drawn icons, whole platform** (Anik): after a trial on the operator Overview, every picture-style icon tile on the site became a white tile with a coloured hand-drawn icon from Streamline Freehand (free, CC BY 4.0; 30 drawings bundled, so no outside requests). Logos, icon buttons, club-logo stand-ins and small icons inside buttons are unchanged. An "Icons by Streamline" credit is one small link in the site footer (Anik later removed it from the side navbar and drawer to keep them clean; one visible credit is what CC BY 4.0 asks). Checks after the roll-out: lint and build; journeys 26/26; resilience 9/9; responsive visitor, student and operator 0 findings (fixed the credit link's tap size on the auth pages); hover 37/37 student dashboard, 20/20 My Activity, 26/26 notifications, 20/20 home.
  - **Checks:** lint and build; journeys 26/26 (operator checks read the new cards); responsive operator, student and visitor 0 findings; hover 38/38 on the dashboard and every side-navbar link. Selected tabs on Members, Events and Notices still have no hover; they belong to screens 21, 22 and 25. Tested: Reject popup and Cancel, Approve and its toast (then restored in the local data), Edit profile opens the form.
- **Live reload for the demo (2026-12-06, Anik's go-ahead):** demo planned for **Tue, Dec 8**. `seed_showcase --fresh --allow-remote` (after a dry run) loaded fresh showcase data on the shared database; the live site now shows the hand-drawn logos, the new profile pictures and current dates, and every record left for the live demo is in place (logged in `backend/FRONTEND_REQUIREMENTS.md`, shared-database changes). The data stays right for the demo until about Dec 11.
- **Live site check (2026-12-06, Anik):** one name for the join button ("Request to join", also on the club page). Vercel deploys `main` automatically; the live bundle and the Render backend were checked to carry the latest code (admin branding, `avatar` on registrations). Read-only checks on https://jnuverse.vercel.app: journeys 25/26 (My Reports was only slower than the check; correct when opened), responsive audit 120 screens 0 findings. Fixed: the dashboard's get-started checklist flashed "5 of 6" for a set-up club while its notices were still loading on the slower live server; it now waits for that data. Live **data** still differs from the local copy until the reload (Phase 7): old club logos, old profile pictures, notices that look "Edited", dates loaded on Dec 1.
- **Showcase Phase 7 started (2026-12-06):** Anik presents alone (about 15 minutes), with a live platform-team account for the report review (needs Anik's and Atik's go-ahead) and the local site as the backup. The private demo script and accounts sheet are written (the records left for the live demo were checked against the seed data). `backend/docs/DEMO_RUNBOOK.md` rewritten for the showcase data (no passwords or logins: the repo is public); `backend/docs/LOCAL_TEST_STACK.md` explains loading the showcase data locally. Still to do: the demo date, the live reload and admin account (go-ahead each), the rehearsal.
- **Walkthrough screen 31: a new club's first login** (tested end to end on the local site: registered "Walkthrough Test Club" through the website, signed in, opened every club tool, added a description; the test club and its account were then deleted):
  - **Welcome:** "Welcome to JnUVerse" on the first visit instead of "Welcome back".
  - **Get your club ready:** six steps that tick themselves from the club's data, each linking to the right place, with a progress ring; hidden once everything is done.
  - **Analytics with no events:** one friendly card with New event instead of dashes and empty boxes.
  - **Wording:** the operator's Members box on the club page in plain words.
  - **Checks:** lint and build; backend 462 passed; journeys 26/26; responsive 0 findings; hover 36/36 (new club dashboard) and 33/33 (Analytics).
- **Walkthrough screen 30: Django admin (report review)** (backend only; checked with a local-only admin account, `admin@jnuverse.local`, never on the shared database):
  - **Branding:** "JnUVerse admin", home heading "Platform team".
  - **Safe report review:** reports read "Spam report on Cultural Forum"; only Status can change (reporter, club, event, reason and details are read-only, even against a forged form); no Add button.
  - **Better list:** search, Reported / Reported by / Sent / Updated columns, links to the reported club or event, bulk "Mark … under review / resolved / dismissed" that also updates the date students see.
  - **Safe Users page:** Django's user form (hashed password + Reset password) instead of a raw password field; search and role filters.
  - **Read-only sections:** Events, Collaboration requests and Event ratings (ratings without who gave them).
  - **Checks:** backend 462 passed (7 new admin tests); `manage.py check` clean; no migration needed.
- **Walkthrough screen 28: Event report and ratings panel** (checked as the Robotics operator; read only):
  - **Plain words:** "Who came" and "Ratings" instead of "Report 1/2"; no "÷", "Completed", "Upcoming / ongoing"; the ratings panel lost "Auditorium Consensus", "Rating Tier", "Audience Share", "Strict Privacy Safeguard" and its Refresh button.
  - **New rating graph:** Anik asked for a different style and chose the **donut ring** out of three screenshots (stacked bar, dots, ring); used on the report and in the panel.
  - **Before the event ends:** one card with the end time and the registrations so far, instead of empty boxes and zeros.
  - **Extras:** the rating window line (7 days after the event), the top department line, and a department CSV.
  - **Department chart from Anik's picture:** rounded bars on a light track filled to each department's attendance ("1 of 2 · 50%"), the top-department line in an amber box beside Download CSV, names that wrap.
  - **Cards, text, footer:** dashboard-style cards; 13–15 px; site footer. **Fix:** Attendees said "Students can still register" on an ended event; now "Registration closed".
  - **Checks:** lint and build; backend 455 passed; journeys 26/26 (the report step now waits for "Who came"); responsive 0 findings; hover 23/23 (report) and 25/25 (Attendees with the panel).
- **Walkthrough screen 27: Analytics** (checked as the Robotics operator; read only):
  - **Plain words:** "Your club" and "How your club compares" instead of "Report 5" / "Report 3"; no "Launched … completed events only", "Published · Completed", "Upcoming / ongoing", "Fill rate" or "Showing:".
  - **Honest month chart:** grouped columns (Registered, Attended) instead of a line between two months, with the note that attendance only counts ended events (December's 18 Robo Soccer registrations can't have attendance yet).
  - **Cards, logos and rank:** four dashboard-style cards; each club's hand-drawn logo in the comparison; "You're 1st of 6 clubs for registrations" (5th for attendance, 1st for rating).
  - **Phone and CSV:** the events table becomes small cards on a phone (it ran off the screen); Download CSV of the events.
  - **Text, hover and footer:** 13–15 px; hover on the selected pills; site footer; 24 px tap targets on the phone event links.
  - **Disk full (2026-12-06):** the test scripts never deleted their headless Chrome profiles; 547 of them (17 GB) filled the disk. They were deleted and `scripts/lib/cdp.mjs` now removes its profile itself.
  - **Checks:** lint and build; backend 455 passed; journeys 26/26 (the analytics step now reads the Events card); responsive 0 findings; hover 33/33.
- **Walkthrough screen 26: Collaborations** (tested with a test request to Photography Society: sent, then cancelled; the request and its 2 notifications were then deleted from the local database; Accept and Decline popups opened and closed only):
  - **Plain, true words:** no Verified badges, BST, "Protocol Registry ID", "confirmation dispatch", "intra-club register", "societies" or "loaded records"; the Accept / Decline / Cancel popups say what really happens.
  - **Real logos:** every request, partner and Propose card shows the club's hand-drawn logo.
  - **New:** a partner clubs strip, Sort (newest / oldest), and picking the club from logo cards (a club with a waiting request is greyed out).
  - **Modern popups and toasts:** Details, Accept, Decline, Cancel request and Propose; closing Propose with typed text asks first (it used to lose the text).
  - **Cards, text and phone:** four dashboard-style cards; text 13–15 px instead of 10–11 px; chips wrap on a phone; 24 px tap targets on text links; site footer.
  - **Checks:** lint and build; backend 455 passed; journeys 26/26; responsive 0 findings; hover 29/29.
- **Walkthrough screen 25: Notices** (tested end to end with a members-only test notice: posted, edited, deleted; its notifications went with it):
  - **Plain words and times:** no "Broadcast Policy", "Immutable", "Approved Club Roster", "Campus Broadcast", "cascades deletion", BST or Refresh; the department is named once, not three times.
  - **Who it reaches:** audience cards with who can see the notice and who gets a notification (a department notice notifies every student in that department).
  - **Live preview** of the club-page card while writing; **Edited** note on changed notices; **View on club page** instead of Preview.
  - **Anik's follow-up:** a **Sort** dropdown (Newest first / Oldest first); the notice card redesigned (he chose **design A, date tile**, out of three shown as screenshots) with **hand-drawn icons** for the audience, time, view, edit and delete; the department shows as "CSE students" instead of "Computer Science and Engineering (CSE)" on every card (4 new Freehand drawings).
  - **Modern popups and toasts:** Escape or Cancel with typed text asks "Discard this notice?" (it used to throw the text away); Delete asks in the modern popup.
  - **Cards, text and phone:** four dashboard-style cards; text 13–15 px instead of 10–11 px; chips wrap on a phone; site footer.
  - **Seed fix:** seeded notices looked "Edited" because `updated_at` stayed at the seed time; `seed_showcase` now back-dates both (new test, logged in `backend/FRONTEND_REQUIREMENTS.md`); local database corrected, the shared one at the next fresh reseed.
  - **Checks:** lint and build; backend 455 passed; journeys 26/26; responsive 0 findings; hover 33/33.
- **Event page as an operator** (follow-up to screen 24): "Club Operator Workspace" became "Your club's event" with plain words and the tools (Edit event, Attendees, Report); another club's operator no longer sees an Edit button that would fail; no Add to calendar on a draft. Checked on a draft, an upcoming, an ended and another club's event.
- **Walkthrough screen 24: Attendees and attendance** (tested as the Robotics operator; attendance saved once and put back, so the local data is unchanged):
  - **Plain words and times:** no "Confirmed RSVPs", BST, "Student Privacy Notice" or "Retry Roster Connection"; "Ended" like Manage events; top row Ratings / Report / View event. View event opened a new tab that was signed out when Anik had signed in without "Remember me" (the sign-in lives in that one tab); it now opens in the same tab, and unsaved ticks ask first.
  - **Saving:** a bar at the bottom while ticks are unsaved (Undo / Save attendance), a browser warning, "Leave without saving?" on any app link, and a toast after saving.
  - **Cards and pictures:** Registered, Attended ("5 of 6 · 83% came"), Seats left; each student's picture (small backend addition: `avatar` on the event registrations list, logged for Atik).
  - **Extras:** search, All / Attended / Absent chips, Download CSV (no emails); before the event starts the Attended column is hidden.
  - **Text and phone:** 13–15 px instead of 10–11 px; the top row no longer wraps or gets cut off on a phone; site footer.
  - **Checks:** lint and build; backend 454 passed; journeys 26/26; responsive 0 findings; hover 25/25 (ended event) and 20/20 (upcoming).
- **Walkthrough screen 23: New / edit event** (tested end to end on the local site with a test event that was then deleted with its 9 notifications):
  - **Plain words:** "New event", Details, Photo, When and where, Seats, "Times are Dhaka time" (no BST / UTC), "Unlimited seats", short tips.
  - **Saving:** one line on when the photo saves; "Unsaved changes" note, discard popup and browser warning; after saving, back to Manage events with a toast.
  - **Real preview:** the same card students see on the Events page, updating as you type.
  - **New:** Save and publish (drafts and new events, after a popup) and quick length buttons (1 / 2 / 3 hours, All day).
  - **Checks:** lint and build; journeys 26/26; responsive operator 0 findings; hover 21/21.
- **Walkthrough screen 22: Manage events** (tested as the Robotics operator; popups closed without confirming):
  - **Fewer buttons:** each event shows its main action (Publish / Edit / Attendees), View and a More menu instead of five or six buttons; the greyed "Locked" pill is gone.
  - **Plain words and times:** no "BST", times like "4:00 – 7:00 PM", no "RSVP", no jargon eyebrow or captions, no Refresh button; site footer.
  - **Modern popups and toasts:** Publish and Cancel event ask in the modern popup with the event photo; a toast follows each.
  - **Cards and text:** four dashboard-style cards; text 13–17 px; tabs react on hover and wrap on a phone.
  - **Later:** the ratings panel (shared with the event report) still has old wording; screen 28.
  - **Checks:** lint and build; journeys 26/26; responsive operator 0 findings; hover 41/41; backend 454 passed.
- **Local data tidy-up (Anik, 2026-12-05):** Nusrat Jahan's Robotics request set back to pending (approved during a manual check); her two older approval notifications (Debate Circle, Green Earth) were removed by mistake and restored with their original dates. Every student got a random profile picture that matches male / female (`students.csv`, local database; live at the next fresh seed).
- **Walkthrough screen 21: Members and requests** (tested as the Robotics operator, popups cancelled, no data changed):
  - **Modern popups and toasts:** Reject (it used the browser's own confirm box) and Remove ask in the modern popup with the student's picture and details; every result is a toast.
  - **Clear actions:** Approve / Reject / Remove are labelled buttons, not tiny icons; the selected tabs and chips react on hover (32/32).
  - **Clean rows:** no "Active" + "Enrolled Member" on every row (an applicant was even labelled "Active"), no Verified badge; "Member since Sep 3, 2026" / "Applied Nov 30, 2026"; tabs "Members (7)" / "Requests (1)".
  - **Cards, sort and CSV:** three dashboard-style cards; sort by name, newest or batch; Download CSV of the list shown (no emails).
  - **Font size** (Anik asked to check it): rows and controls went from 11–12 px to 13–15 px, labels to 12 px.
  - **Phone and footer:** department chips wrap; site footer.
  - **Checks:** lint and build; journeys 26/26; responsive operator 0 findings (made the sort box a 24 px+ tap target); hover 32/32.
- **Walkthrough screen 20: club page as the operator** (tested as the Robotics operator):
  - **Real preview:** the Student View card's Follow and Request Membership are greyed copies that cannot be clicked, with "Preview: this is what students see. The buttons work for students only."
  - **Phone order:** About and the edit form come first, the preview after (students still see the follow / join card first).
  - **Plain words and one save rule:** Logo, Cover photo, About the club, Contact email, Interests; no "Editable" / "Public" pills; one line explains that photos save at once and the rest with Save changes.
  - **Status card folded in:** the "Club Status · Active · Read-only" card is gone; the name field says only the JnUVerse admin can change it.
  - **Unsaved changes:** a note by Save, "Discard your changes?" on Cancel (Keep editing / Discard changes), and a browser warning before leaving; site footer with the Streamline credit.
  - **Checks:** lint and build; journeys 26/26; responsive operator, student and visitor 0 findings; hover 24/24 (operator) and 20/20 (student) on the club page; the discard flow tested both ways.
- **Hand-drawn club logos** (Anik, before screen 20): the six demo logos are now white with a hand-drawn ring and a picture in the club colour (picture only, no name, so they stay clear at card size): robot head (Robotics, after comparing gears, microchip and a robotic arm), speech bubbles (Debate), instant camera (Photography), theatre masks (Cultural), whistle (Sports), sprout (Green Earth). Debate, Photography, Cultural and Sports use Streamline Freehand (CC BY 4.0); the robot head and sprout are original drawings. Made by `frontend/scripts/showcase-images.mjs --logos-only`; credits in `backend/data/showcase/images/CREDITS.md`. Loaded into the local database only; the live site gets them at the next `seed_showcase --fresh` (needs Anik's go-ahead). An Arduino-board drawing was left out because it is a trademark.
- **Walkthrough screen 17: My Activity:**
  - **A more modern graph** (Anik's request): the score's segmented bar became an animated ring with the score in the middle. The legend beside it prints each part's amount and share, so nobody has to judge angles. Hover or focus a part to lift it and see its numbers in the middle.
  - **Activity level and a tip:** "Getting started" (0–4), "Active" (5–9) or "Very active" (10+), a bar showing how many points to the next level, and one tip chosen from the student's own numbers.
  - **"Rate recent events" goes to the ratings:** it opens the dashboard's "Rate your recent events" section (it used to open the top of the dashboard). It is hidden when there is nothing to rate.
  - **Footer** like the other student pages.
  - **No report number:** the small line above the heading says "Your activity report" (it said "Report 4 · Your activity report"; Anik: a student never sees Reports 1–3 and 5, so the number meant nothing to them).
  - **Checks:** lint and build; journeys 26/26 (the score check now reads the number in the ring); responsive student 36 screens, 0 findings; hover 19/19; "Rate now" lands on the ratings section (checked).
- **Walkthrough screen 18: My Reports** (checked as Anik, Rakib, Sadia and Shakil: one report in each status, plus a student with none):
  - **Phone cards:** on a phone each report is a card; the table used to scroll sideways and cut the status off.
  - **Less repetition:** one "How reports work" card instead of four privacy lines (name line, pill, "Visible only to you", notice).
  - **Plain words:** "Your reports" instead of "Activity Log"; no count tiles (Anik), no report codes, record badge or HTTP code; a friendly empty state with links.
  - **Where a report stands:** progress steps (Received → Under review → Resolved / Dismissed) with one line on what the step means, a "What the statuses mean" card, and a "Updated" date when the status changed. The date needed `updated_at` in the reports API (backend change by Anik, logged in `backend/FRONTEND_REQUIREMENTS.md`; the seed now gives reviewed showcase reports a believable date).
  - **Modern cards** (Anik: the cards looked ordinary): each report is its own card tinted by its status (lavender, mint or grey) with a faint watermark icon and a glassy progress panel, and lifts on hover; "How reports work" is a deep blue gradient card with each rule in a glassy tile; the status guide uses the coloured status pills.
  - **Footer and hover:** site footer; the selected flag icon in the navbar reacts on hover (11/11).
  - **Checks:** lint and build; backend 454 passed; journeys 26/26 (My Reports now checks every report is listed); API contract clean; responsive student 36 and operator 48 screens, 0 findings.
- **Nabil's `MANUAL_TEST_SCRIPT.md`** now uses the showcase accounts and data, and runs on the live site, which Anik reloads afterwards.
- **Next:** Anik's own walkthrough of every screen; then Phase 7.

