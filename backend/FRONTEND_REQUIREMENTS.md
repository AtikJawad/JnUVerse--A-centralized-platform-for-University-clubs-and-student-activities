# JnUVerse Backend — Frontend Integration Requirements & API Handoff

**Platform:** JnUVerse (Centralized Platform for University Clubs & Student Activities)  
**Target Audience:** Backend MVP Coder (Atik Jawad) & Development Team  
**Author:** Frontend MVP Coder (Anik Khondokar)  
**Stage:** Week 9 — Integration & Testing (originally Step 1 Foundation & Architecture Audit)  
**Date:** October 2026 · **Last updated:** 2026-11-29  

---

## A. Purpose

This document formally specifies the API contracts, response payloads, role permissions, validation rules, and backend capabilities required by the React frontend for **JnUVerse**.

### Core Tenets:
1. **Separation of Concerns:** The React frontend is implemented independently of the Django backend. The frontend communicates exclusively via HTTP with the Django REST Framework (DRF) API (`/api/`) and **never connects directly to PostgreSQL or Supabase**.
2. **Handoff & Review:** This document acts as the contract bridge between frontend and backend. All requested endpoints, parameters, and behaviors must be reviewed, validated, and scheduled by the backend developer.
3. **No Assumptions:** This document clearly distinguishes between **endpoints that are already verified in code** and **endpoints that are currently missing, planned, or requiring confirmation**. Merely having a database model in Django does not mean an endpoint is operational.
4. **Verification Requirement:** All API contracts must be verified against actual code execution and DRF test suites.

---

## Current Status at a Glance (2026-11-28, after reviewing backend commit `d0cc389`)

- **Backend:** Weeks 1–9 delivered (Week 9: local test stack, login returns `club` for operators, demo data re-seeded with attendance and three departments, three new test files — see `frontend/docs/backend-handoff/WEEK_09_BACKEND_HANDOFF.md`). **Frontend:** Weeks 1–8 integrated; Week 9 Stages 1–7 done — integration test report `frontend/docs/testing/INTEGRATION_TEST_REPORT.md`, role matrix `npm run audit:roles` 120/120 (Stage 6: UML diagrams checked against the implementation, `frontend/docs/testing/UML_DIAGRAM_VALIDATION.md`; no backend change needed, please confirm the API points in Week 9 handoff §5.6).
- **Contract:** still clean after the Week 9 backend changes — `npm run audit:api` 64/64 operations, 0 mismatches; `npm run test:resilience` 9/9.
- **Week 10 (2026-11-29):** backend delivered `b0d68f0` (rate limits, production hardening, security review, demo runbook); requests 7–9 fixed, 7 verified on the deployed API. Frontend: showcase Phase 1 done (placeholder text removed; no API change, `audit:api` 64/64).
- **What the frontend needs from the backend now:** the two open questions in `backend/docs/frontend-handoff/showcase/README.md` §4. Showcase work (Anik, frontend and backend) is tracked in `backend/docs/frontend-handoff/showcase/` and `frontend/docs/backend-handoff/showcase/`. Request 10 (club verification) is deferred until after the demo.

## Open Requests for the Backend (consolidated)

| # | Request | Why | Priority | Status |
|:---:|---|---|:---:|---|
| 1 | Test database for Week 9 | Shared Supabase database must not receive automated writes. | High | **Resolved** — local stack (`backend/docs/LOCAL_TEST_STACK.md`, `config.settings_local`). Not yet set up on the frontend developer's Mac (no PostgreSQL installed there). |
| 2 | Re-seed the demo data | Expired time-based figures. | High | **Resolved & verified** — demo1: 4 upcoming, 3 to rate; democlub1: 2 upcoming, 9 registrations in 7 days; Robotics interests restored. |
| 3 | Seed attendance | Reports looked empty. | High | **Resolved & verified** — Robotics attendance 77.8 %; Rated Workshop 4/4 attended, response rate 75 %; six clubs have comparison data. |
| 4 | Spread demo students across departments | One-bar chart. | Medium | **Resolved & verified** — Bangla, English, History. |
| 5 | *(Cosmetic)* Regenerate `docs/api/openapi.yml` | Per-app Swagger tags. | Low | Answered (command documented); not regenerated yet. Either developer can run it. |
| 6 | *(Optional)* `club` in the operator login response | Saves a `/me` call. | Low | **Resolved & verified; adopted by the frontend** — same fields as `/api/auth/me/`; students unchanged. The frontend no longer calls `/me` after operator login (Week 9 Stage 4). |
| 7 | **Fix `attendance_rate` in `GET /api/analytics/student-activity/`** | It can exceed 100 % (demo1 shows **116.7 %**): the numerator counts every attended registration, including events that started but have not ended, while the denominator counts only ended events (`apps/analytics/views.py`, `StudentActivityView`). Suggested fix: count attended registrations of ended published events in the numerator (keep `events_attended` as the total if wanted). | **High** | **Resolved & verified** (`9398023`) — demo1 shows 100.0 % on the local and the deployed API (2026-11-29). |
| 8 | **Fix the logins in `LOCAL_TEST_STACK.md`** | It says all logins use `Str0ng-Pass-123`, but only `club1@example.com` does: `bootstrap_local_demo` calls `seed_demo_events` without `--password`, so `demo1…demo5` (and the `democlub1…5` operators, not listed) get the default `Demo-Pass-12345`. Either pass `--password Str0ng-Pass-123` in `bootstrap_local_demo` or document both passwords and the operator accounts. | Medium | **Resolved** (`9398023`) — every local demo account now uses `Str0ng-Pass-123`; not yet tried on the Mac. |
| 9 | macOS steps in `LOCAL_TEST_STACK.md` | The guide is Windows PowerShell only (`E:\…`, `venv\Scripts\activate`, `$env:`); the frontend developer uses macOS. A short macOS/zsh variant (Homebrew PostgreSQL, `source venv/bin/activate`, `export VAR=…`) would let both run the local stack. | Low | **Resolved** (`9398023`) — macOS steps added; not yet tried. |
| 10 | **Club verification by the University Admin** | Not implemented: a club registered through `POST /api/auth/register/club/` is active and listed at once, `is_verified` is always `true`, and Django admin has no approve/reject. Proposal §5.5: a club applies, the admin approves or rejects, a pending club cannot operate. Needs a pending state (for example the operator created inactive, or a `Club.status`), admin approve/reject, pending clubs hidden from public lists and unable to log in or act, and a clear message on the registration and login pages (frontend). | Medium | **Deferred** (2026-11-29, Anik): not needed for the demo; all demo clubs are created verified. Kept open for after the demo. |

## Checking Frontend Compatibility After an API Change

1. Regenerate the spec: `python manage.py spectacular --file ../docs/api/openapi.yml` (from `backend/`).
2. Run the contract audit: `cd frontend && npm run audit:api`. It lists frontend calls to paths or methods the spec no longer has, missing trailing slashes, and backend operations no screen uses; it exits 1 on a mismatch.
3. Run the role matrix (backend only, read-only): `npm run audit:roles`. It checks 30 GET operations as visitor, student, own-club operator and other-club operator and exits 1 if a status code changed.
4. Optional end-to-end checks against a running dev server and backend (read-only): `npm run test:resilience`, `npm run test:journeys`.

## Changes Made on the Shared Database During Frontend Testing

The frontend keeps automated checks read-only. Known writes so far (all on `[DEMO]` data, restored by a re-seed):
- 2026-11-28, Week 7 Stage 1: a test logo was uploaded to `[DEMO] Robotics Club` and removed immediately (logo back to `null`).
- Week 7 manual QA by the frontend developer: `[DEMO] Robotics Club` interests now include Entrepreneurship and Environment (seed: Technology, Programming, Robotics). Other manual QA steps (uploads, approvals, reports, attendance) may also have changed `[DEMO]` data.
- 2026-11-28: the backend developer re-seeded the shared database (`d488455`), which reset all `[DEMO]` data including the changes above. Frontend checks since then have been read-only.
- **2026-12-01, showcase Phase 5 (Anik's go-ahead):** `seed_showcase --allow-remote --remove-legacy` run from Anik's machine (one transaction, committed 16:40 Dhaka time).
  - **Removed:** all `[DEMO]` data (5 clubs, 19 events, 10 `@demo.jnuverse.test` accounts); "JnU IT Club" and "JnU Research Society" with their operator accounts (`she…@gmail.com`, `club1@example.com`); the Gmail test accounts of Atik, Tahmida and Anik on B220305043/44/47, and their 3 sample valid-student records.
  - **Added:** the showcase data (21 records, 19 students, 6 operators, 6 clubs, 20 events and all activity).
  - **Images:** 26 images uploaded to the Supabase bucket. An earlier attempt the same day stalled on a dropped connection and was rolled back; its 26 unused uploads were deleted.
  - **Kept:** the second Atik Gmail account, `tes…@student.jnu.ac.bd` and the one older logo file from 10 Nov.
  - **Checks since then** (`audit:api`, `test:resilience`, `test:journeys`, `audit:roles` against the live site) were read-only; the demo states were checked unchanged afterwards.
- **2026-12-04, showcase Phase 6, profile picture and bio (Anik's go-ahead):**
  - **Migration:** `migrate accounts 0003` was run on the shared database **before** the code was pushed. It adds two empty columns, `accounts_studentprofile.avatar` and `bio`; the old code ignored them (live API and site checked: 200).
  - **Pictures:** the 19 registered showcase students got the avatar from `students.csv` (a one-off update of `avatar` only, for profiles without a picture; nothing else changed). `seed_showcase` now sets them too, and never replaces a picture a student chose.
- **2026-12-01, showcase Phase 6, club cover photo (Anik's go-ahead):**
  - **Migration:** `migrate clubs 0005` was run on the shared database **before** the code was pushed. It adds the empty column `clubs_club.cover_image`; the old code ignored it.
  - **Covers:** after Render deployed `71273ff`, `seed_showcase --allow-remote` (no reset) attached the 6 club cover photos (uploaded to the Supabase bucket). All other counts were unchanged.
  - **Interests:** the same run gave Anik's account the Sports and Environment interests from `students.csv`.
  - **Checked:** 6/6 covers open; live `test:journeys` 26/26, `test:resilience` 9/9, `audit:roles` 120/120.
- **2026-12-06, showcase Phase 7: live reload for the demo (Anik's go-ahead; demo planned Tue, Dec 8):**
  - **Run:** `seed_showcase --fresh --allow-remote` from Anik's Mac (production `.env`), after a `--dry-run` with the same counts. It removed the showcase data (6 clubs, 20 events, 25 accounts) and loaded it again: 6 clubs, 20 events, 19 student and 6 operator accounts, 128 registrations, 44 ratings, 9 notices, 156 notifications, 4 collaborations, 4 reports. About 2 minutes.
  - **Brings to the live site:** the hand-drawn club logos (uploaded to the Supabase bucket; the old files deleted), the gender-matched profile pictures, report dates, and notices that no longer look "Edited".
  - **Not touched:** accounts outside the showcase data. No admin account was created in this run.
  - **Checked (read-only):** Robo Soccer 18/19, Drone Building Session a draft, Nusrat and Sumaiya waiting at Robotics, Green Earth's collaboration pending, ROS attendance unmarked, Anik has not rated Arduino, followed Sports or asked to join Green Earth, Tahmida has no account; new logos and pictures shown on https://jnuverse.vercel.app.

---

## Weekly Handoff Documentation Index

Phase-by-phase requirements, acceptance criteria, and specific endpoint contracts are organized in:

- [Week 1: Project Foundation & Health Check](docs/frontend-handoff/WEEK_01_REPOSITORY_AUDIT_AND_DESIGN_FOUNDATION.md) (Status: **Completed & Verified**)
- [Week 2: Authentication, Registration & Student Verification](docs/frontend-handoff/WEEK_02_AUTHENTICATION_AND_LOGIN_UI.md) (Status: **Completed & Verified**)
- [Week 3: Club Discovery, Profiles & Memberships](docs/frontend-handoff/WEEK_03_CLUB_DISCOVERY_AND_MEMBERSHIP.md) (Status: **Delivered & Integrated**)
- [Week 4: Events & RSVP Registration](docs/frontend-handoff/WEEK_04_EVENTS_AND_REGISTRATION.md) (Status: **Delivered & Integrated**)
- [Week 5: Notices & Notifications](docs/frontend-handoff/WEEK_05_NOTICES_AND_NOTIFICATIONS.md) (Status: **Delivered & Integrated**)
- [Week 6: Ratings (1–5 Stars Only) & Collaborations](docs/frontend-handoff/WEEK_06_RATINGS_AND_COLLABORATION.md) (Status: **Delivered & Integrated**)
- [Week 7: Content Reports & Dashboards](docs/frontend-handoff/WEEK_07_REPORTS_AND_DASHBOARDS.md) (Status: **Delivered & Integrated**)
- [Week 8: Five Analytical Reports](docs/frontend-handoff/WEEK_08_ANALYTICAL_REPORTS.md) (Status: **Delivered & Integrated**)
- [Week 9: Cross-Module Integration & Comprehensive Testing](docs/frontend-handoff/WEEK_09_INTEGRATION_AND_TESTING.md) (Status: **Backend delivered (`d0cc389`); frontend Stages 1–7 done — see §4–5.7; manual write-flow QA pending**)
- [Week 10: Finalization & Delivery](docs/frontend-handoff/WEEK_10_FINALIZATION_AND_DELIVERY.md) (Status: **Frontend plan ready; backend pending — see §4 for what the frontend needs**)

---

## B. Existing API Inventory

> **Update 2026-11-28:** The backend now exposes **64 operations** (see `docs/api/openapi.yml`), all used by the frontend. The table below is the original Week 1–3 inventory; the "Partially Implemented" and "Not Implemented" tables (B.2, B.3) were all resolved by the Week 3–8 backend handoffs.

Based on an audit of `backend/config/urls.py`, `backend/apps/accounts/`, `backend/apps/clubs/`, and open apps:

### 1. Implemented and Verified in Code

| Feature | HTTP Method | Endpoint Path | Implementation Status | Auth Required | Frontend Usage | Notes & Limitations |
|:---|:---|:---|:---|:---|:---|:---|
| **Health Check** | `GET` | `/api/health/` | **Verified** | None (`AllowAny`) | App initialization check | Returns `{"status": "ok", "project": "JnUVerse backend"}`. |
| **Student Registration** | `POST` | `/api/auth/register/student/` | **Verified** | None (`AllowAny`) | Student Registration Page (`/register`) | Requires `student_id`, `email`, `department`, `batch`, `password`, `password_confirm`. Validated against `ValidStudentRecord`. Returns 201 with `User` data. |
| **Club Registration** | `POST` | `/api/auth/register/club/` | **Verified** | None (`AllowAny`) | Operator Registration Page | Requires `club_name`, `email`, `password`, `password_confirm`, optional `description`, `contact_email`. Creates operator account with role `club_operator` and verified `Club`. |
| **User Login** | `POST` | `/api/auth/login/` | **Verified** | None (`AllowAny`) | Login Page (`/login`) | Body: `{ "identifier": "...", "password": "..." }`. Accepts student ID or email. Returns `{ "access", "refresh", "user" }`. |
| **Token Refresh** | `POST` | `/api/auth/refresh/` | **Verified** | None (`AllowAny`) | Axios Response Interceptor (`api.js`) | SimpleJWT refresh endpoint. Body: `{ "refresh": "..." }`. Returns `{ "access" }`. |
| **Current User Session** | `GET` | `/api/auth/me/` | **Verified** | Bearer JWT (`IsAuthenticated`) | Session restore on mount (`AuthContext.jsx`) | Returns `{ "id", "email", "student_id", "name", "department", "batch", "role", "club" }`. |
| **Department List** | `GET` | `/api/auth/departments/` | **Verified** | None (`AllowAny`) | Registration department selector dropdown | Returns `{ "departments": [...] }` with 38 JnU departments. |
| **Club Discovery & Search** | `GET` | `/api/clubs/` | **Verified** | None (`AllowAny`) | Explore Clubs screen | Paginated (`page`, `page_size`, max 50). Supports `?search=<name>`. Annotates `follower_count`, `member_count`, `is_following`, `my_membership`. |
| **Club Detail** | `GET` | `/api/clubs/<slug>/` | **Verified** | None (`AllowAny`) | Club Profile screen | Returns detailed club profile annotated with follower and member counts, following status, and membership state. |
| **Club Profile Update** | `PATCH` | `/api/clubs/<slug>/` | **Verified** | Bearer JWT (`IsClubOperator` + Owner) | Operator Club Settings | Editable fields: `description`, `contact_email`, `interests` (Week 7). **`logo` is no longer accepted here** — use `PUT/DELETE /api/clubs/<slug>/logo/` (Week 7 image addendum). |
| **Follow Club** | `POST` | `/api/clubs/<slug>/follow/` | **Verified** | Bearer JWT (`IsStudent`) | Club Profile "Follow" toggle | Creates `ClubFollow` for student. Returns `{"following": true, "follower_count": int}` (201 or 200). |
| **Unfollow Club** | `DELETE` | `/api/clubs/<slug>/follow/` | **Verified** | Bearer JWT (`IsStudent`) | Club Profile "Unfollow" toggle | Deletes `ClubFollow` for student. Returns 204 No Content. |
| **Check My Membership** | `GET` | `/api/clubs/<slug>/membership/` | **Verified** | Bearer JWT (`IsStudent`) | Club Profile membership badge | Returns `{ "status": "pending"|"approved"|null, "requested_at": "..."|null }`. |
| **Request Membership** | `POST` | `/api/clubs/<slug>/membership/` | **Verified** | Bearer JWT (`IsStudent`) | Club Profile "Join Club" action | Submits join request. Returns 201/200 `{ "status": "pending", "requested_at": "..." }`. |
| **Leave Club / Cancel Request** | `DELETE` | `/api/clubs/<slug>/membership/` | **Verified** | Bearer JWT (`IsStudent`) | Club Profile "Leave Club" action | Sets status to `left`. Returns 204 No Content. |
| **List Approved Members** | `GET` | `/api/clubs/<slug>/members/` | **Verified** | Bearer JWT (`IsClubOperator` + Owner) | Operator Member Management | Returns paginated list of approved members. **Note: Student emails are withheld for privacy.** |
| **List Membership Requests** | `GET` | `/api/clubs/<slug>/membership-requests/` | **Verified** | Bearer JWT (`IsClubOperator` + Owner) | Operator Request Review queue | Returns paginated list of pending membership requests. |
| **Approve Membership** | `POST` | `/api/clubs/<slug>/memberships/<uuid>/approve/` | **Verified** | Bearer JWT (`IsClubOperator` + Owner) | Operator review action | Updates status from `pending` to `approved`. Returns 200 with updated membership record. Returns 409 if not pending. |
| **Reject Membership** | `POST` | `/api/clubs/<slug>/memberships/<uuid>/reject/` | **Verified** | Bearer JWT (`IsClubOperator` + Owner) | Operator review action | Updates status from `pending` to `rejected`. Returns 200 with updated membership record. Returns 409 if not pending. |
| **Remove Member** | `DELETE` | `/api/clubs/<slug>/memberships/<uuid>/` | **Verified** | Bearer JWT (`IsClubOperator` + Owner) | Operator remove member action | Updates status from `approved` to `removed`. Returns 204 No Content. Returns 409 if not approved. |

### 2. Partially Implemented or Requiring Confirmation

> **Resolved:** "My Clubs" is served by `GET /api/clubs/?joined=true` / `?following=true` (Week 3); club categories were replaced by the shared interests list (Week 7).

| Feature | Proposed / Unverified Endpoint | Status in Backend Code | Required Confirmation from Backend Developer |
|:---|:---|:---|:---|
| **Student's Joined Clubs List ("My Clubs")** | Proposed: `GET /api/clubs/my/` or filter `GET /api/clubs/?joined=true` | Currently no explicit endpoint or filter parameter exists in `ClubListView`. | Can backend add a query parameter `?filter=my-clubs` to `ClubListView`, or a dedicated `GET /api/clubs/my/` endpoint for authenticated students? |
| **Club Category Filtering** | Proposed: `GET /api/clubs/?category=...` | Model has no explicit `category` field currently; `search_fields = ["name"]`. | Is a club category/genre taxonomy planned (e.g. cultural, research, tech, debate), or should frontend search by keyword/tag? |

### 3. Not Implemented & Required for Later Stages

> **Resolved:** everything below was delivered in Weeks 4–7 (final paths differ from these proposals, e.g. ratings use `PUT /api/events/<id>/rating/`, notices use `/api/notices/`). See the weekly backend handoffs and `openapi.yml`.

| Feature | Target Week | Proposed Path | Model Status | Endpoints Status | Notes |
|:---|:---:|:---|:---|:---|:---|
| **Event Listing & Search** | Week 4 | `GET /api/events/` | Model `Event` exists in `apps/events/` | **No views or routes wired** | Needs filter by status (`published`), club slug, upcoming vs past dates. |
| **Event Detail** | Week 4 | `GET /api/events/<uuid>/` | Model `Event` exists | **No views or routes wired** | Public details, venue, start/end dates, remaining capacity. |
| **Event Create / Update** | Week 4 | `POST/PATCH /api/events/` | Model `Event` exists | **No views or routes wired** | Restricted to `IsClubOperator` for their own club. |
| **Event RSVP / Registration** | Week 4 | `POST /api/events/<uuid>/register/` | Model `EventRegistration` exists | **No views or routes wired** | Restricted to `IsStudent`. Enforces capacity limit & unique student registration constraint. |
| **Cancel Event RSVP** | Week 4 | `DELETE /api/events/<uuid>/register/` | Model `EventRegistration` exists | **No views or routes wired** | Sets status to `cancelled`. |
| **Student Notifications List** | Week 5 | `GET /api/notifications/` | Model `Notification` exists in `apps/notifications/` | **No views or routes wired** | Restricted to `IsAuthenticated`. Ordered by `-created_at`. Needs unread indicator. |
| **Mark Notification as Read** | Week 5 | `PATCH /api/notifications/<uuid>/read/` | Model `Notification` exists | **No views or routes wired** | Sets `read_at = timezone.now()`. |
| **Club Notice Creation** | Week 5 | `POST /api/clubs/<slug>/notices/` | Model `Notice` exists | **No views or routes wired** | Restricted to `IsClubOperator`. Audience: `public`, `followers`, `members`, or `department`. |
| **Post-Event Rating Submission** | Week 6 | `POST /api/events/<uuid>/ratings/` | Model `EventRating` exists in `apps/feedback/` | **No views or routes wired** | Restricted to `IsStudent` who attended/registered. **Numeric rating 1 to 5 only. No written comments.** |
| **Event Rating Aggregate** | Week 6 | `GET /api/events/<uuid>/ratings/summary/` | Model `EventRating` exists | **No views or routes wired** | Average star rating and count. |
| **Collaboration Request Create** | Week 6 | `POST /api/collaborations/` | Model `CollaborationRequest` exists | **No views or routes wired** | Restricted to `IsClubOperator`. Prohibits requesting own club. Unique pending per pair. |
| **Collaboration List & Review** | Week 6 | `GET/POST /api/collaborations/...` | Model `CollaborationRequest` exists | **No views or routes wired** | List sent/received requests; accept or reject. |
| **Content Report Submission** | Week 7 | `POST /api/reports/` | Model `ContentReport` exists in `apps/reports/` | **No views or routes wired** | Allows students to flag inappropriate club or event. Note: Resolution is via Django Admin. |

---

## C. Authentication Requirements

### 1. Role-Based Access Control (RBAC)
The system supports **exactly two roles**:
- `student` (Student)
- `club_operator` (Club Operator)

*(Note: The previously considered university admin role was removed. Clubs are verified upon account creation).*

### 2. Student Registration Contract
- **Endpoint:** `POST /api/auth/register/student/`
- **Request Body (JSON):**
  ```json
  {
    "student_id": "B220305047",
    "email": "anik12@gmail.com",
    "department": "Computer Science and Engineering (CSE)",
    "batch": 22,
    "password": "Str0ng-Pass-123",
    "password_confirm": "Str0ng-Pass-123"
  }
  ```
- **Backend Rules Verified:**
  - `student_id` is automatically uppercased and trimmed.
  - `email` is lowercased and trimmed.
  - Must match an active `ValidStudentRecord` pre-seeded by the university.
  - Password validated against Django core validators.
  - Returns `201 Created` with `UserSerializer` object.
  - Returns `400 Bad Request` with `{"non_field_errors": ["Student ID and email do not match a valid JnU student record."]}` if not matching registrar data.

### 3. Login Contract
- **Endpoint:** `POST /api/auth/login/`
- **Request Body (JSON):**
  ```json
  {
    "identifier": "B220305043",
    "password": "Str0ng-Pass-123"
  }
  ```
- **Backend Rules Verified:**
  - `identifier` accepts either the student's email OR their JnU Student ID.
  - Returns `200 OK`:
    ```json
    {
      "access": "<JWT access token>",
      "refresh": "<JWT refresh token>",
      "user": {
        "id": "uuid",
        "email": "atikjawad@gmail.com",
        "student_id": "B220305043",
        "name": "Atik Jawad",
        "department": "Computer Science and Engineering (CSE)",
        "batch": 22,
        "role": "student"
      }
    }
    ```

### 4. Authenticated Session Retrieval
- **Students (showcase Phase 6):** `avatar` (`"m1"`…`"f6"` or `null`) and `bio`; change them with `PATCH /api/auth/me/` `{avatar?, bio?}`. Anyone signed in: `POST /api/auth/me/password/` `{current_password, password, password_confirm}` → 204.
- **Endpoint:** `GET /api/auth/me/`
- **Headers:** `Authorization: Bearer <access_token>`
- **Response:** Current user details. If user is a `club_operator`, includes nested `club` object:
  ```json
  {
    "id": "uuid",
    "email": "club1@example.com",
    "student_id": null,
    "name": "JnU Research Society",
    "department": null,
    "batch": null,
    "role": "club_operator",
    "avatar": null,
    "bio": null,
    "club": {
      "id": "uuid",
      "name": "JnU Research Society",
      "slug": "jnu-research-society",
      "description": "...",
      "logo": null,
      "contact_email": "club1@example.com",
      "is_verified": true
    }
  }
  ```

---

## D. Club & Membership Requirements

### 1. Privacy & Domain Rules
- **One Operator per Club:** Each club has exactly one authorized operator account.
- **Student Privacy:** Club operators **must never** receive student email addresses. The `MembershipSerializer` intentionally restricts exposed fields to: `id`, `student_id`, `name`, `department`, `batch`, `status`, `requested_at`, and `reviewed_at`.
- **Automatic Club Verification:** `is_verified` is hardcoded to `true` on creation.

### 2. Follow / Unfollow Workflow
- `POST /api/clubs/<slug>/follow/` creates follow link and returns updated `follower_count`.
- `DELETE /api/clubs/<slug>/follow/` removes follow link and returns `204 No Content`.

### 3. Membership Lifecycle
- `POST /api/clubs/<slug>/membership/` submits a join request (`status: "pending"`).
- `GET /api/clubs/<slug>/membership-requests/` returns pending requests for the operator.
- `POST /api/clubs/<slug>/memberships/<uuid>/approve/` moves request to `approved`.
- `POST /api/clubs/<slug>/memberships/<uuid>/reject/` moves request to `rejected`.
- `DELETE /api/clubs/<slug>/memberships/<uuid>/` removes an approved member (`status: "removed"`).
- `DELETE /api/clubs/<slug>/membership/` allows a student to leave a club (`status: "left"`).

---

## E. Events & Registration Requirements (Week 4 Focus)

The database models `Event` and `EventRegistration` are implemented, but API endpoints remain unexposed. The frontend will require:

1. **`GET /api/events/`**:
   - Query parameters: `?club=<slug>`, `?upcoming=true`, `?search=<keyword>`, `?page=1`.
   - Response: List of published events with title, venue, starts_at, ends_at, capacity, attendee_count, is_registered.
2. **`GET /api/events/<uuid>/`**:
   - Full event description, club details, registration availability.
3. **`POST /api/events/`** *(Operator Only)*:
   - Body: `title`, `description`, `venue`, `starts_at`, `ends_at`, `capacity`, `status` (`draft` or `published`).
4. **`POST /api/events/<uuid>/register/`** *(Student Only)*:
   - Enforces capacity limit. Returns 400 if event is full or ends_at is in the past.

---

## F. Notices & Notifications Requirements (Week 5 Focus)

1. **`GET /api/notifications/`**:
   - Paginated notifications for the authenticated user, indicating `type`, `title`, `message`, `read_at`, `created_at`.
2. **`PATCH /api/notifications/<uuid>/read/`**:
   - Marks a single notification as read.
3. **`POST /api/notifications/mark-all-read/`**:
   - Optional convenience endpoint to mark all notifications as read.
4. **`POST /api/clubs/<slug>/notices/`** *(Operator Only)*:
   - Body: `title`, `body`, `audience` (`public`, `followers`, `members`, `department`), `target_department`.

---

## G. Feedback & Ratings Requirements (Week 6 Focus)

1. **Rating-Only Rule:**
   - Feedback is **strictly rating-only (1 to 5 stars)**.
   - There are **no written comments, reviews, or text fields** in the `EventRating` model.
2. **Submission Constraint:**
   - `UniqueConstraint(fields=["event", "student"])` prevents duplicate submissions.
   - Student must have registered for the event.
3. **Proposed Endpoints:**
   - `POST /api/events/<uuid>/ratings/`: Body: `{"rating": 5}`.
   - `GET /api/events/<uuid>/ratings/summary/`: Returns `{"average": 4.8, "total_ratings": 42}`.

---

## H. Collaborations & Content Reports Requirements

1. **Collaborations (Week 6):**
   - Between two distinct clubs.
   - Unique pending constraint per pair.
   - Endpoints needed: `POST /api/collaborations/` (send request), `GET /api/collaborations/` (list sent & received), `POST /api/collaborations/<uuid>/respond/` (accept/reject).
2. **Content Reports (Week 7):**
   - The model `ContentReport` exists to flag inappropriate clubs or events.
   - Endpoint needed: `POST /api/reports/` with fields: `club_slug` OR `event_id`, `reason` (`inappropriate`, `spam`, `misleading`, `harassment`, `other`), `details`.
   - Resolution is handled through Django Admin by developers.

---

## I. Dashboard Data Requirements

To avoid unnecessary analytical endpoints, the frontend can derive most metrics from existing annotated queries:

| Metric | Source / Approach | Backend Action Required? |
|:---|:---|:---|
| **Club Follower Count** | Already provided in `ClubPublicSerializer.follower_count` | None (Operational) |
| **Club Member Count** | Already provided in `ClubPublicSerializer.member_count` | None (Operational) |
| **Pending Request Count** | Can be retrieved from `ClubMembershipRequestListView.count` | None (Operational) |
| **Student's Joined Clubs Count** | Currently requires a dedicated filter or endpoint | **Recommended:** Add `?my_clubs=true` to `ClubListView` |
| **Unread Notification Count** | Will be needed for header notification badge | Add `unread_count` header or summary field |

---

## J. Contract Details Required for Integration

For all upcoming endpoints, please maintain the standard DRF error response structure:
- **Validation Errors (400):** `{"<field_name>": ["Error message 1", "..."]}` or `{"non_field_errors": ["..."]}`
- **Authentication Errors (401):** `{"detail": "Authentication credentials were not provided."}`
- **Permission Errors (403):** `{"detail": "You do not have permission to perform this action."}`
- **Conflict Errors (409):** `{"detail": "Only pending requests can be approved."}`
- **Not Found (404):** `{"detail": "Not found."}`
- **Pagination Format:**
  ```json
  {
    "count": 45,
    "next": "http://127.0.0.1:8000/api/clubs/?page=2",
    "previous": null,
    "results": [...]
  }
  ```

---

## K. CORS & Local Development Configuration

Current settings as used by the frontend (updated 2026-11-28):

- **Backend Base URL:** local `http://127.0.0.1:8000`; deployed `https://jnuverse-a-centralized-platform-for.onrender.com` (Render free tier — the first request after idling can take about a minute; the frontend shows a "waking up the server" notice after 4 s).
- **Frontend Origins:** `http://localhost:5173` (dev) and `https://jnuverse.vercel.app` (production). Vercel preview URLs and other local ports (e.g. `vite preview`) are not in `CORS_ALLOWED_ORIGINS`.
- **JWT Lifespan:** access token 30 minutes, refresh token 7 days (Week 2 handoff). When refresh fails the frontend signs the user out with a "session expired" message.
- **Database:** `backend/.env` currently points at the **shared Supabase database** (also used by the deployed app). See Open Request 1.
- **Seed Commands:**
  ```bash
  python manage.py import_student_records data/student_records_sample.csv
  python manage.py seed_demo_events --reset --allow-remote   # removes [DEMO] data only
  python manage.py seed_demo_events --allow-remote           # recreates demo data with fresh dates
  ```

---

## L. Prioritized Backend Task Checklist

| Plan Week | Module / Capability | Status | Notes |
|:---:|:---|:---|:---|
| **Week 1** | Foundation, project settings, `/api/health/` | **Completed & Tested** | Verified operational |
| **Week 2** | `accounts`: User roles (Student, Operator) | **Completed & Tested** | Verified operational |
| **Week 2** | `accounts`: Student & Club registration | **Completed & Tested** | Validated against registrar DB |
| **Week 2** | `accounts`: JWT login, refresh, `/api/auth/me/` | **Completed & Tested** | Verified operational |
| **Week 2** | `accounts`: Department list endpoint | **Completed & Tested** | 38 JnU departments |
| **Week 3** | `clubs`: Club list with search & pagination | **Completed & Tested** | Verified operational |
| **Week 3** | `clubs`: Follow & Unfollow endpoints | **Completed & Tested** | Verified operational |
| **Week 3** | `clubs`: Membership request, approve, reject, leave, remove | **Completed & Tested** | Verified operational |
| **Week 3** | `clubs`: Student "My Clubs" filter query param | **Completed & Integrated** | `?joined=true` / `?following=true` |
| **Week 4** | `events`: list, detail, filters, create/edit, publish/cancel, registration | **Completed & Integrated** | Week 4 handoff |
| **Week 5** | `notifications` and `notices` | **Completed & Integrated** | Week 5 handoff |
| **Week 6** | `feedback` ratings and `collaborations` | **Completed & Integrated** | Week 6 handoff |
| **Week 7** | `reports`, dashboards, interests, logo/banner uploads | **Completed & Integrated** | Week 7 handoff + addendum |
| **Week 8** | Attendance and the five analytical reports | **Completed & Integrated** | Week 8 handoff |
| **Week 9** | Integration defect fixes & validation | **Delivered** (`d0cc389`) | Requests 1–6 resolved; new requests 7–9 above |
| **Week 10** | Final documentation, deployment & security review | **Scheduled** | [Week 10 handoff](docs/frontend-handoff/WEEK_10_FINALIZATION_AND_DELIVERY.md) |

---

## M. Change Log

- **2026-10-24 (Step 1 Foundation):** Initial creation of `FRONTEND_REQUIREMENTS.md`. Audited all 7 apps, recorded 20 verified endpoints from Week 1–3, documented privacy rules, and prioritized upcoming requirements for Weeks 4–10.
- **2026-11-28 (Week 9):** Added "Current Status", consolidated "Open Requests", "Checking Frontend Compatibility", and "Changes Made on the Shared Database"; marked Weeks 3–8 delivered and integrated; updated the club `PATCH` row (no `logo`), CORS/JWT/database/seed settings, and the task checklist.
- **2026-11-28 (Week 9 review of `d0cc389`):** Marked requests 1–6 resolved with verification results; added request 7 (student `attendance_rate` > 100 %), 8 (local stack password) and 9 (macOS steps); noted the shared-database re-seed.
- **2026-11-28 (Week 9 Stage 4):** Request 6 adopted by the frontend. Stage 4 audit was read-only on the shared database (logins and two cancelled dialogs only).
- **2026-11-28 (Week 9 Stage 5):** Frontend journeys 26/26 (UI matches API); manual test script for the tester (`frontend/docs/testing/MANUAL_TEST_SCRIPT.md`) targets the local test stack and depends on request 8.
- **2026-11-28 (Week 9 Stage 6):** UML diagrams validated against the implementation (`frontend/docs/testing/UML_DIAGRAM_VALIDATION.md`). No backend request; the diagrams show 4 wrong status codes, the collaboration related-event step in the wrong place, and miss `ContentReport` / `attended` (handoff §5.6). Read-only on the shared database.
- **2026-11-28 (Week 9 Stage 7):** Integration test report published; new read-only role matrix `npm run audit:roles` (120/120). Open: request 7 (backend defect), requests 8–9 (local stack docs).
- **2026-11-28 (Week 10 plan):** Frontend Week 10 plan published; Week 10 handoff §4 lists what the frontend needs (deployed backend, media host for the CSP, requests 7–9, pre-demo re-seed, final API docs link).
- **2026-11-29 (Week 10 backend review + showcase Phase 1):** Backend Week 10 (`b0d68f0`) reviewed; requests 7–9 resolved (7 verified on the deployed API). Frontend removed all placeholder text (no API change). New request 10: club verification is not implemented. Showcase plan announced (handoff §5.2): new `seed_showcase` command and replacement of the live demo data, with Anik's go-ahead. Read-only on the shared database.
- **2026-11-29 (showcase folders):** New folders `backend/docs/frontend-handoff/showcase/` (what the backend needs to know) and `frontend/docs/backend-handoff/showcase/` (Anik's own backend changes for the demo data). Decided: the old demo data, "JnU IT Club" and "JnU Research Society" will be removed from the shared database in showcase Phase 5.
- **2026-11-29 (showcase Phase 2):** Demo dataset files added in `backend/data/showcase/` (no existing backend file changed, nothing loaded). Registration page batch suggestion fixed (ID year − 4). Details: `frontend/docs/backend-handoff/showcase/PHASE_2_DATASET.md`.
- **2026-11-29 (showcase Phase 3):** Club logos and event banners added in `backend/data/showcase/images/` (4.5 MB; banners are free Unsplash photos, logos are simple original designs, final version 2026-12-01; credits in `CREDITS.md`); generator `frontend/scripts/showcase-images.mjs`. No backend code changed, nothing uploaded. Details: `frontend/docs/backend-handoff/showcase/PHASE_3_IMAGES.md`.
- **2026-12-01 (showcase Phase 4):** New command `seed_showcase` (`apps/accounts/management/commands/`) and `tests/test_seed_showcase.py` (6 tests; suite 418 passed). New files only. Tested on a local PostgreSQL; nothing written to the shared database. Note: `data/student_records_sample.csv` holds three team members' real student IDs, which may clash with the showcase records on the shared database (checked read-only in Phase 5). Details: `frontend/docs/backend-handoff/showcase/PHASE_4_SEED_COMMAND.md`.
- **2026-12-01 (showcase Phase 5, live load):** The shared database now holds only the showcase data (see "Changes Made on the Shared Database"). `seed_showcase` was made faster for remote runs (batched writes: 376 database calls, about 3 minutes; connection keep-alives; progress lines) and gained `--skip-images`, a remote image-storage guard and older-account clean-up in `--remove-legacy` (suite 420 passed). Live checks: `audit:api` 64/64, `test:resilience` 9/9, `test:journeys` 26/26, `audit:roles` 120/120. Details: `frontend/docs/backend-handoff/showcase/PHASE_5_LIVE_LOAD.md`.
- **2026-12-01 (showcase Phase 6, session 1):** Frontend fixes from the screen walkthrough (21 findings). The rate-limit response (429) now shows "Too many attempts. Please wait N seconds and try again."; the wait comes from `Retry-After`, or from the number in `detail` when the browser cannot read the header across origins. To use the header directly, add `Retry-After` to the CORS exposed headers (optional). Data: Anik's interests in `backend/data/showcase/students.csv` gained Sports and Environment. No API change.
- **2026-12-04 (showcase Phase 6, profile edit):** **API addition:** students choose a profile picture (12 drawn avatars, keys `m1`–`f6`) and a short bio with `PATCH /api/auth/me/`; anyone signed in changes their password with `POST /api/auth/me/password/` (rate limited); `avatar` and `bio` on `/api/auth/me/`, `avatar` on the operator member lists (migration `accounts 0003`, 21 tests, suite 452; migration and the showcase students' pictures applied to the shared database with Anik's go-ahead). Made by Anik with notice to the backend; see `frontend/docs/backend-handoff/showcase/PHASE_6_PROFILE_EDIT.md`.
- **2026-12-01 (showcase Phase 6, club cover photo):** **API addition:** `cover` on clubs, and `PUT`/`DELETE /api/clubs/{slug}/cover/` (migration `clubs 0005`, 8 tests, suite 431). Made by Anik with notice to the backend; see `frontend/docs/backend-handoff/showcase/PHASE_6_CLUB_COVER.md`. The frontend shows covers on the club page, the featured club on Explore Clubs and the home page, with upload, replace and remove in Edit Profile.
- **2026-12-04 (showcase Phase 6, My Reports):** **API addition (no migration):** `updated_at` on each report in `GET /api/reports/` (the field already existed on `ContentReport`; it moves when the team changes the status in Django admin). My Reports shows it as "Updated …". `seed_showcase` now gives reviewed showcase reports a believable `updated_at` (`updated_days_ago` in `data/showcase/activity.json`; a "Received" report keeps its sent date). 2 tests (suite 454), OpenAPI updated. Made by Anik; nothing written to the shared database (the dates apply at the next `seed_showcase --fresh`).
- **2026-12-05 (showcase Phase 6, profile pictures):** `data/showcase/students.csv` avatars re-drawn at random (fixed seed 2026), male pictures for male students and female for female, each picture used at most twice, distinct faces within Robotics; Anik keeps his own choice (m1). `test_seed_showcase` now reads Atik's expected picture from the CSV. Data only, no code or migration; nothing written to the shared database (the seed keeps a student's existing picture, so the live site changes only at `seed_showcase --fresh`).
- **2026-12-05 (showcase Phase 6, attendees page):** **API addition (no migration):** `avatar` on each row of `GET /api/events/{id}/registrations/` (the student's chosen picture key, `""` when none; same field as the operator member lists). Still no email or contact details. `test_event_registration` updated for the new field. Used by the attendees page (walkthrough screen 24) to show student pictures. Made by Anik with notice to the backend.
- **2026-12-05 (showcase Phase 6, notices):** `seed_showcase` now back-dates a seeded notice's `updated_at` together with its `created_at` (before, `updated_at` stayed at the seed time, so every seeded notice looked edited). New test `test_seeded_notices_are_not_marked_edited`. The operator's Notices page (walkthrough screen 25) shows "Edited …" when `updated_at` is later than `created_at`. Data only, no API or migration change; the local database was corrected the same way, the shared database gets it at the next fresh reseed. Made by Anik with notice to the backend.
- **2026-12-06 (showcase Phase 6, Django admin):** the admin at `/admin/` is now usable by the platform team (walkthrough screen 30, Anik's choices). **No migration, no API change.** Branding "JnUVerse admin" / "Platform team" (`config/urls.py`); `ContentReport.__str__` ("Spam report on Cultural Forum"); the reports admin keeps everything the student sent read-only (only Status changes), has no Add button, search (details, reporter, club, event), columns Reported / Reported by / Sent / Updated, a link to the reported club or event (admin and website) and bulk actions "Mark … under review / resolved / dismissed" that also set `updated_at` (My Reports shows "Updated …"); the Users page uses Django's `UserAdmin` (password shown hashed with Reset password, not a raw field; search and role filters); read-only Events, Collaboration requests and Event ratings (ratings without the student, like the website). New setting `FRONTEND_URL` (defaults to the first `CORS_ALLOWED_ORIGINS` entry) for the website links. New `tests/test_admin.py` (7 tests, suite 462). There is still no admin account in the showcase data: one was made only in Anik's local database. Made by Anik with notice to the backend.
