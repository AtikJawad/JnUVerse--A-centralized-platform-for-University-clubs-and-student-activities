# Week 10 — Finalization, Production Verification & Course Delivery

**Focus:** Final UI fixes, regression testing on the deployed stack, frontend security review, demo preparation and final documentation  
**Status:** **Planned — Stage 1 Next**  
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
