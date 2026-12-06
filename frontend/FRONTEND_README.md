# JnUVerse Frontend — Architecture, Development & Documentation Guide

**Platform:** JnUVerse (A Centralized Platform for University Clubs & Student Activities)  
**Institution:** Jagannath University (JnU), Dhaka, Bangladesh  
**Course:** Software Engineering Course Project (10-Week Development Cycle)  
**Author / Frontend MVP Coder:** Anik Khondokar  
**Last Updated:** October 2026  

---

## 1. Frontend Purpose & Technology Stack

JnUVerse provides an official, modern digital campus gateway for Jagannath University students and club operators. The frontend provides real-time club discovery, registrar-verified student authentication, membership application tracking, event registrations, and campus communications.

### Core Stack
- **UI Framework:** React 18.3 (`react`, `react-dom`)
- **Build Tool:** Vite 5.3 (`@vitejs/plugin-react`)
- **Language:** JavaScript (ES modules, React JSX)
- **Styling:** Tailwind CSS 3.4 + PostCSS + Autoprefixer
- **Routing:** React Router 6 (`react-router-dom`)
- **HTTP Client:** Axios 1.7 (`axios`)
- **Typography:** Plus Jakarta Sans (Google Fonts: 400, 500, 600, 700, 800)
- **Icons:** Google Material Symbols Outlined
- **Code Quality:** ESLint 8.57 (`eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

---

## 2. Directory & File Structure

```
frontend/
├── FRONTEND_README.md               # Primary authoritative frontend overview (this document)
├── README.md                        # Compatibility pointer to FRONTEND_README.md
├── docs/
│   ├── testing/                     # Week 9: test documents
│   │   ├── INTEGRATION_TEST_REPORT.md   # Frontend integration test report (results, defects, open items)
│   │   ├── MANUAL_TEST_SCRIPT.md        # Manual script for all data-changing flows (local test stack)
│   │   └── UML_DIAGRAM_VALIDATION.md    # UML diagrams vs implementation: traceability and differences
│   └── workflow/                    # 10-Week frontend implementation history and planning
│       ├── WEEK_01_REPOSITORY_AUDIT_AND_DESIGN_FOUNDATION.md
│       ├── WEEK_02_AUTHENTICATION_AND_LOGIN_UI.md
│       ├── WEEK_03_CLUB_DISCOVERY_AND_MEMBERSHIP.md
│       ├── WEEK_04_EVENTS_AND_REGISTRATION.md
│       ├── WEEK_05_NOTICES_AND_NOTIFICATIONS.md
│       ├── WEEK_06_RATINGS_AND_COLLABORATION.md
│       ├── WEEK_07_REPORTS_AND_DASHBOARDS.md
│       ├── WEEK_08_ANALYTICAL_REPORTS.md
│       ├── WEEK_09_INTEGRATION_AND_TESTING.md
│       └── WEEK_10_FINALIZATION_AND_DELIVERY.md
├── scripts/                         # Week 9: read-only checks (Node 22 + installed Chrome, no dependencies)
│   ├── lib/cdp.mjs                  # Headless Chrome driver over the DevTools Protocol
│   ├── audit-api-contract.mjs       # npm run audit:api — frontend calls vs openapi.yml
│   ├── audit-roles.mjs              # npm run audit:roles — role-permission matrix (GET only)
│   ├── audit-responsive.mjs         # npm run audit:responsive — screenshots + layout/a11y checks
│   ├── test-resilience.mjs          # npm run test:resilience — 404, session expiry, slow/offline
│   └── test-journeys.mjs            # npm run test:journeys — UI vs API for visitor/student/operator
├── public/
│   ├── favicon.svg                  # Primary-blue squircle favicon with centered Material Symbols hub mark
│   └── favicon.ico                  # Multi-resolution ICO fallback (16x16, 32x32, 48x48) for browser tab compatibility
├── src/
│   ├── assets/                      # Static assets and graphics
│   ├── components/                  # Reusable Stitch UI design components
│   │   ├── Badge.jsx                # Category, role, status & department pill tags
│   │   ├── Button.jsx               # Stitch full-pill buttons with loading states & variants
│   │   ├── Card.jsx                 # Elevated white surface cards with subtle borders
│   │   ├── ClubLogo.jsx             # Week 7: uploaded club logo with icon/initials fallback
│   │   ├── ImageUploadField.jsx     # Week 7: Stitch logo/banner upload block (drag & drop, change, remove)
│   │   ├── InterestPicker.jsx       # Week 7: toggle chips over the 13 interests (students & clubs)
│   │   ├── InterestTags.jsx         # Week 7: read-only interest chips
│   │   ├── InterestsPrompt.jsx      # Week 7: skippable "Choose your interests" dashboard card
│   │   ├── ReportModal.jsx          # Week 7: report a club or event (reason + details)
│   │   ├── charts/                       # Week 8: hand-built SVG charts (no chart library)
│   │   │   ├── chartTheme.js                # Validated palette, tokens, niceTicks()
│   │   │   ├── ChartFrame.jsx               # Chart card: title, legend, Chart/Table switch, tooltip
│   │   │   ├── BarChart.jsx                 # Ranked horizontal bars (emphasis mode)
│   │   │   ├── ColumnChart.jsx              # Columns (rating distribution, ordinal ramp)
│   │   │   ├── LineChart.jsx                # One-axis line chart with crosshair tooltip
│   │   │   ├── Figures.jsx                  # MetricRow, HeroFigure, SegmentedBar
│   │   │   └── useChartWidth.js             # Real-width SVG sizing
│   │   ├── dashboard/
│   │   │   └── StudentDashboardSections.jsx  # Week 7: Stitch student dashboard sections
│   │   ├── DialogA11y.jsx           # Week 9: dialog focus entry, Tab trap, Escape, focus return
│   │   ├── EmptyState.jsx           # Empty list and search state presentation
│   │   ├── ErrorBoundary.jsx        # Week 9: per-route crash fallback and "JnUVerse was updated" message
│   │   ├── ErrorAlert.jsx           # Accessible error banner for DRF validation feedback
│   │   ├── Input.jsx                # Form input field with icons, labels, and error states
│   │   ├── JnUHubMark.jsx           # Reusable JnU brand mark and central hub symbol
│   │   ├── LoadingState.jsx         # Accessible spinner and async state presentation
│   │   ├── Navbar.jsx               # Reusable responsive navigation header with role-aware links
│   │   ├── ServerStatusNotice.jsx   # Week 9: "waking up the server" and offline notices
│   │   └── ProtectedRoute.jsx       # RBAC route guard supporting 'student' and 'club_operator'
│   ├── context/
│   │   └── AuthContext.jsx          # User state, token lifecycle, login, register, logout
│   ├── hooks/                       # Custom reusable React hooks
│   │   └── useClubCount.js          # Live club count and clubs-per-interest (sign-in pages, dashboard hero)
│   ├── layouts/                     # Shared layout wrappers for student & operator views
│   ├── pages/                       # Route-level screens
│   │   ├── ClubDetail.jsx           # Club profile, follow/unfollow, membership application & operator edits
│   │   ├── Dashboard.jsx            # Week 7: Stitch student dashboard (GET /api/dashboard/student/)
│   │   ├── EventDetail.jsx          # Event profile, schedule, venue, capacity tracking & student RSVP actions
│   │   ├── ExploreClubs.jsx         # Club directory explorer with search, category filtering & pagination
│   │   ├── ExploreEvents.jsx        # Campus events discovery, filters, search, featured spotlight & pagination
│   │   ├── Login.jsx                # One login for students and club operators (Remember me, role-based dashboard)
│   │   ├── MyClubs.jsx              # Student portal: joined societies, pending requests, and followed clubs
│   │   ├── MyActivity.jsx           # Week 8: report 4 — student activity score and figures
│   │   ├── MyReports.jsx            # Week 7: Stitch reports interface — the user's own reports
│   │   ├── NotFound.jsx             # Week 9: 404 page for unknown URLs
│   │   ├── OperatorAnalytics.jsx    # Week 8: reports 5 (own club) and 3 (club vs club) with date filter
│   │   ├── OperatorDashboard.jsx    # Week 7: Stitch club operator dashboard (GET /api/dashboard/club/)
│   │   ├── OperatorEventAnalytics.jsx # Week 8: reports 1 (departments) and 2 (ratings) for one event
│   │   ├── OperatorEventForm.jsx    # Club operator event creation & editing with live preview & Dhaka timezone
│   │   ├── OperatorMembers.jsx      # Operator portal: pending request approval/rejection & member list
│   │   ├── Profile.jsx              # Week 7: student account details and interests
│   │   ├── Register.jsx             # Stitch-aligned student registration (orbital left, form right, registrar sync)
│   │   └── RegisterClub.jsx         # Club registration "Register your club" (form left, picture right, as Stitch)
│   ├── services/
│   │   └── api.js                   # Axios client with JWT request & 401 refresh interceptors
│   ├── utils/                       # Shared utility functions and formatting helpers
│   │   ├── banner.js                # Week 7: event banner background style with readability tint
│   │   ├── clubTheme.js             # Week 7: Stitch dashboard club palette (icon, tint, pill)
│   │   └── format.js                # Week 8: percent / rating / count / month formatters ("—" for null)
│   ├── App.jsx                      # App root with React Router route declarations
│   ├── index.css                    # Tailwind directives, base font, and custom keyframe animations
│   └── main.jsx                     # Application bootstrap mounting into #root
├── .env                             # Local frontend environment variables (git-ignored)
├── .env.example                     # Example environment template
├── .eslintrc.cjs                    # ESLint configuration
├── index.html                       # HTML entry point with Google Fonts preconnect
├── package.json                     # Frontend dependencies and npm scripts
├── postcss.config.js                # PostCSS configuration
├── tailwind.config.js               # Centralized Stitch design tokens and theme extensions
├── vercel.json                      # Vercel SPA routing rewrite rules (directs all paths to index.html)
└── vite.config.js                   # Vite bundler configuration
```

---

## 3. Setup and Run Instructions

The frontend runs locally against the Django REST Framework backend (`http://127.0.0.1:8000`).

```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Create local environment file if missing
cp .env.example .env

# 4. Start local development server (Vite runs on http://localhost:5173)
npm run dev

# 5. Execute production build validation
npm run build

# 6. Execute ESLint validation
npm run lint

# 7. Preview production build locally
npm run preview
```

### Vercel Deployment Configuration

The frontend is prepared for deployment to Vercel to allow teammates to access the web application publicly against the deployed Render backend:

- **Public Backend Service (Render):** `https://jnuverse-a-centralized-platform-for.onrender.com`
- **Backend Health Check:** `GET https://jnuverse-a-centralized-platform-for.onrender.com/api/health/` -> `{"status":"ok","project":"JnUVerse backend"}`
- **Backend Swagger Docs:** `https://jnuverse-a-centralized-platform-for.onrender.com/api/docs/`

#### Vercel Project Settings (Vercel Dashboard)
When importing the repository into Vercel, configure the following project build and deployment settings:

| Setting | Value | Description |
|:---|:---|:---|
| **Root Directory** | `frontend` | Informs Vercel that `package.json` and Vite config reside in `frontend/` |
| **Framework Preset** | `Vite` | Automatically detected by Vercel |
| **Build Command** | `npm run build` | Produces production-optimized assets |
| **Output Directory** | `dist` | Default output directory of Vite |
| **Environment Variable Name** | `VITE_API_BASE_URL` | Injected at build time by Vite |
| **Environment Variable Value** | `https://jnuverse-a-centralized-platform-for.onrender.com` | Verified Render public backend URL |

#### Client-Side SPA Routing ([`vercel.json`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/vercel.json))
Because the application uses React Router with HTML5 browser history navigation (`/login`, `/register`, `/register/club`, etc.), direct URL access or page refreshes on non-root paths must be redirected to `index.html`. This is handled by `frontend/vercel.json`:
```json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

#### Live Vercel Deployment Details
- **Project Name:** `jnuverse`
- **Team Scope:** `rebel-0c2e`
- **Live Deployed URL:** [https://jnuverse.vercel.app](https://jnuverse.vercel.app)
- **Deployment-Specific URL:** `https://jnuverse-4idyb8nc2-rebel-0c2e.vercel.app`
- **Inspection Dashboard:** `https://vercel.com/rebel-0c2e/jnuverse`
- **Deployment Mode:** Direct local file upload via Vercel CLI (no Git repository connection).
- **Environment Variable Configured:** `VITE_API_BASE_URL=https://jnuverse-a-centralized-platform-for.onrender.com` (Production & Preview).

#### Render Backend CORS Requirement
The Django REST Framework backend on Render uses `django-cors-headers` reading from the `CORS_ALLOWED_ORIGINS` environment variable.
Update the Render backend environment variable with the assigned Vercel domains:
- **Variable Name:** `CORS_ALLOWED_ORIGINS`
- **Exact Setting for Render:**
  ```
  CORS_ALLOWED_ORIGINS=http://localhost:5173,https://jnuverse.vercel.app,https://jnuverse-4idyb8nc2-rebel-0c2e.vercel.app
  ```
*(Comma-separated, without trailing slashes).*

### Default Testing & Verification Policy
To optimize development velocity and token efficiency, the project follows this default verification policy:
1. **Source Code & Contract Inspection:** Verify component logic, props, routes, and API payloads via static inspection.
2. **Standard Quality Gate:** Run `npm run lint` (ESLint) and `npm run build` (Vite production bundle) on all changes.
3. **No Automatic Browser/Screenshot Automation:** Automatic headless Chrome runs, Playwright sessions, and screenshot capture are disabled by default.
4. **On-Demand Visual Testing:** Browser-based testing and screenshot captures are executed only when explicitly requested by the user. If browser testing is critically necessary to diagnose an issue, request confirmation first.

---

## 4. Authentication & API Integration Architecture

### Strict DRF API Consumer
The React frontend connects **only** through standard HTTP/JSON requests with the Django backend at `VITE_API_BASE_URL` (default: `http://127.0.0.1:8000`).
- **No Direct Database Access:** The frontend never connects directly to Supabase, PostgreSQL, or backend files.
- **JWT Storage:** Tokens are stored in browser `localStorage` as `access_token` and `refresh_token`.
- **Bearer Token Interceptor:** [`services/api.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/services/api.js) automatically attaches `Authorization: Bearer <access_token>` to every authenticated request.
- **Automatic 401 Refresh Queue:** When an access token expires, Axios intercepts the 401 error, pauses concurrent requests in a queue, calls `POST /api/auth/refresh/`, updates the stored token, and replays all failed requests seamlessly. If refresh fails, it purges authentication tokens and broadcasts an `auth:logout` event.
- **DRF Error Parsing:** `extractErrorMessage(error)` parses standard DRF responses, field validation arrays (`detail`, `non_field_errors`), and network errors into readable strings.
- **Events Service (`eventsAPI`):** Dedicated service export in [`services/api.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/services/api.js) providing 9 backend-verified operations for public event discovery, operator lifecycle control, and student RSVPs.

---

## 5. Design System & Reusable Components

The design system implements the official Google Stitch specifications in `docs/ui/stitch-export/stitch_jnuverse_campus_community_platform/`:

### 1. Centralized Tokens ([`tailwind.config.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/tailwind.config.js))
- **`canvas-base` (`#F8F8FF`):** Atmospheric lavender-tinted background.
- **`surface-white` (`#FFFFFF`):** Elevated cards, inputs, dialogs.
- **`surface-lavender` (`#EBECF9`):** Subdued sections and soft pill containers.
- **`primary` (`#2B34B9`):** JnU brand primary blue; interactive elements and anchors.
- **`primary-hover` (`#1F2792`):** Darker interactive hover state.
- **`secondary` (`#AEACF9`):** Accent badges and indicator rings.
- **`tertiary` (`#B2C7F7`):** Powder blue pill tags and secondary accents.
- **`on-surface` (`#131526`):** Primary headings and body typography.
- **`text-muted` (`#686B7D`):** Helper text, timestamps, and secondary captions.
- **`border-subtle` (`#E2E4F3`):** 1px hairline borders.

### 2. Orbital Club Showcase, Login for Students and Club Operators ([`Login.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/Login.jsx), [`index.css`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/index.css))
On the authentication screens, five official campus club nodes orbit the stable central JnU planet hub, matching the exact club identities and icon mapping used on Registration:
- **Consistent Club Identities:**
  - `JnU IT Club` (`terminal`, `#2B34B9`, `animate-orbit-float-2`)
  - `Debating Society` (`record_voice_over`, `#4285F4`, `animate-orbit-float-3`)
  - `Photo Club` (`photo_camera`, `#EA4335`, `animate-orbit-float-5`)
  - `Cultural Cell` (`theater_comedy`, `#9333EA`, `animate-orbit-float-4`)
  - `Athletics Wing` (`sports_soccer`, `#D97706`, `animate-orbit-float-7`)
- **Readability & Badges:** Each orbiting node displays an accessible pill badge beneath the icon without overlapping the central JnU hub or neighboring nodes.
- **Continuous Organic Floating:** Gentle 2px–6px displacements on separate cycles (5.6s–7.2s) with negative animation delays. Child nodes scale smoothly on hover (`hover:scale-110`).
- **Balanced Login Form Width:** The login form card width is refined to `max-w-[420px]` (centered within `lg:col-span-5`), ensuring compact, balanced inputs on desktop, laptop, and mobile without horizontal overflow.
- **One login page for students and club operators (showcase Phase 6, 2026-12-01):** the backend has a single login endpoint and the dashboard at `/` follows the account's role, so the separate `OperatorLogin.jsx` page was removed. `/operator/login` and `/operator-login` forward to `/login`, and operator-only pages send signed-out visitors to `/login` (they return to the page after signing in).
- **Login details (Phase 6):** wrong ID or password shows "Sign-in failed — The student ID, email or password is not correct. Please check and try again."; **Remember me on this device** (Stitch): unticked keeps the session in `sessionStorage` (signed out when the browser closes), ticked uses `localStorage` (`services/tokenStore.js`); the picture heading reads "Welcome back to campus".
- **Links under the form:** "Don't have an account? Register as Student", "Running a club? Register your club", "Just looking? Browse clubs and events". [`RegisterClub.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/RegisterClub.jsx): "Already registered? Sign in" (`/login`).
- **Accessibility:** Fully supports `@media (prefers-reduced-motion: reduce)`, disabling motion completely when requested by user OS settings.

### 3. Student & Club Operator Registration Pages ([`Register.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/Register.jsx), [`RegisterClub.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/RegisterClub.jsx))
Both registration screens share a unified sibling architecture:
- **Two-Column Desktop Alignment:** registration form on the left and the orbital picture on the right (as Stitch and Login; Phase 6 walkthrough), aligned at the same vertical start (`items-start`).
- **Mobile Stacking:** the form comes first (`order-1 lg:order-1`), followed by the picture below (`order-2 lg:order-2`).
- **Clean Form Presentations:** Uncluttered form headers (`Create your account.` for students; `Register your club.` with the button "Register club" for clubs, Phase 6) with clear subtitles and zero extraneous badges or banner links.
- **Club Operator Fields (`POST /api/auth/register/club/`):** `club_name` (req), `email` (req), `description` (opt, max 300 words), `contact_email` (opt), `password` (req), `password_confirm` (req), and authorized executive certification checkbox.
- **Showcase Content:** "Empower Your Campus Society" (club page) and "Connect, Learn & Belong" (student page), 5 floating category nodes and rotating benefit captions. The badges show what the account gives, with no club count (Phase 6, Anik's choice): clubs "Events · Members · Notices" and "One Operator Account per Club"; students "Verified Students" and "Clubs · Events · Notices".
- **Confirmation checkbox (Phase 6):** if the box is not ticked, the message shows right under it ("Please tick this box…"), not at the top of the form where a phone user could not see it. Both registration pages.
- **After a club registers (Phase 6):** "Your club is registered!" with "Sign in with <email> to add your logo, cover photo and interests". The Sign in button opens `/login` with that email already filled in (`location.state.identifier`).
- **Clean Header Layout:** The three authentication screens (`Login.jsx`, `Register.jsx`, `RegisterClub.jsx`) share a clean top header: the JnUVerse brand mark and a "Back to home" link (Phase 6).

### 4. Reusable UI Components
- [`Navbar.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Navbar.jsx): Sticky responsive navigation bar with brand mark, role pill tags, role-aware navigation links (`Overview`, `Explore Clubs`, `My Clubs`, `Events` for students; `Overview`, `Explore Clubs`, `Members`, `Events`, `Notices`, plus secondary `Explore Events` for operators), mobile navigation drawer, and session sign in/out.
- [`Button.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Button.jsx): Full-pill shape (`rounded-full`), supports `primary`, `secondary`, `outline`, `danger`, `ghost`, and `isLoading` spinner state.
- [`Input.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Input.jsx): Rounded-xl input with 1px `#E2E4F3` border, leading icon prefix, helper text, and accessible error state.
- [`Card.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Card.jsx): Elevated surface card with resting and hover shadows.
- [`Badge.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Badge.jsx): Category and status pill tag with live dot indicator.
- [`ErrorAlert.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/ErrorAlert.jsx): ARIA `role="alert"` container for clear DRF error feedback.
- [`JnUHubMark.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/JnUHubMark.jsx): Reusable brand mark supporting header squircle icon and radiant orbital planetary hub.
- [`LoadingState.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/LoadingState.jsx): Accessible spinner for full-screen and section loading.
- [`EmptyState.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/EmptyState.jsx): Clean zero-state display for lists and searches.

### 5. Week 3 Club Discovery & Membership UI Views (Stitch Redesign)
The Week 3 UI was refined directly against the official Google Stitch exports located in `docs/ui/stitch-export/stitch_jnuverse_campus_community_platform/`:

- **Shared Responsive Navigation ([`Navbar.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Navbar.jsx)):**
  - *Reference:* `jnuverse_explore_clubs/code.html` and user reference screenshot.
  - *Design Features:* 80px fixed height (`h-20`), white background with subtle blur (`bg-surface-white/90 backdrop-blur-xl border-b border-surface-lavender`), 3-part mathematically centered grid (`lg:grid-cols-[1fr_auto_1fr]`), left brand mark with lavender `STUDENT PORTAL` badge, center rounded lavender container with `Overview`, `Explore Clubs`, `My Clubs`, and `Events` (deep-indigo active pill `#0810A4`), and right-side controls with notification bell (unread indicator), user profile stack (name + batch/department), circular person profile icon, and logout button. Fully responsive with mobile drawer navigation on tablet/mobile.
- **Club Explorer & Directory ([`ExploreClubs.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/ExploreClubs.jsx)):**
  - *Reference:* `jnuverse_explore_clubs/code.html` and target desktop reference screenshot.
  - *Design Features:* Atmospheric blurred gradient canvas blobs, balanced two-column hero layout (~60% left context, ~40% right floating community cards constellation matching reference screenshot: IT Society, Debating, Science Club, Rover Scout, Cultural Wing, Film & Drama with trailing dot, standalone Sports and Photography squircle badges, and ambient periwinkle dot with subtle staggered vertical floating animations), bold headline wrapping intentionally after "Follow" ("Find your people. Follow" / "your passion.") with saturated indigo-to-periwinkle gradient and tight tracking, enlarged search & filter container (102px height, 14px padding, 76px search input with soft lavender surface, 52px category chips in exact order), redesigned asymmetrical featured community banner (soft lavender-white gradient, ~40px rounded corners, translucent lavender ambient circle, deep-indigo squircle tile, inline handle, verified metadata, and elevated white statistics card with real API metrics), clean `+ Follow` button pairing (Material Symbols `add` icon cleanly paired with `Follow` label text without duplicate plus characters), 3-column card grid, and bottom advisory FAQ banner. Fully responsive from mobile to ultra-wide displays.
- **Club Profile & Management ([`ClubDetail.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/ClubDetail.jsx)):**
  - *Reference:* `jnuverse_club_profile_management/code.html`.
  - *Design Features:* Asymmetric 12-column layout (7 cols left, 5 cols right). Left column features the official club insignia squircle, university verification charter status banner ("Verified Student Guild · Active Charter"), and editable profile form for operators (or rich description view for students). Right column features the "Live Public Preview" student viewport mirror card with cover gradient banner, overlapping avatar, category badges, metrics ribbon, and follow/membership action controls.
- **Student Club Portal ([`MyClubs.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/MyClubs.jsx)):**
  - *Reference:* `jnuverse_my_clubs/code.html`.
  - *Design Features:* Editorial header, 3-card linear overview metric ribbon (Approved Memberships, Pending Requests, Following), filter tab pills with counts, search filter input, and 3-column card grid with status badges.
- **Operator Member Management ([`OperatorMembers.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorMembers.jsx)):**
  - *Reference:* `jnuverse_member_management_redesigned/code.html`.
  - *Design Features:* Editorial context header with club identity card, 3-card key stats bar (Total Enrolled Members, Departments Represented, Pending Applications), search input and department filter pills, clean tabular roster rows with student initials avatars, font-mono student IDs, single-click approve/reject actions for pending requests, and revocation confirmation modal dialog.
  - *Student Privacy Protection:* Strictly adheres to university student data privacy rules: **student email addresses are never exposed or rendered in operator views**.
- **Living Campus Experience Dashboard ([`Dashboard.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/Dashboard.jsx)):**
  - *Reference:* `jnuverse_student_dashboard_living_campus_experience/code.html`.
  - *Design Features:* Hero section with ambient glow, floating constellation interest tiles (Tech & Code, Debate & Eloquence, Sports, Photography, Drama), personal greeting pill, quick-action discovery hubs, and roadmap tiles.

### 6. Week 4 Events & RSVP UI Views
The Week 4 UI implements the official Google Stitch event designs in `docs/ui/stitch-export/stitch_jnuverse_campus_community_platform/jnuverse_events/`:

- **Campus Events Discovery & Explorer ([`ExploreEvents.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/ExploreEvents.jsx)):**
  - *Reference:* `jnuverse_events/code.html` and `jnuverse_art_directed_typography_layout_refinement/code.html`.
  - *Design Features:* Atmospheric blurred gradient canvas glow, eyebrow badge (`CAMPUS LIFE, HAPPENING NOW`), bold headline (`Discover what’s happening.`), asymmetric featured "UP NEXT" event card with real scheduling and capacity stats, search input, status filter pills (`All Events`, `Upcoming`, `Ongoing`, `Past`), 3-column responsive card grid (`lg:grid-cols-3 md:grid-cols-2`), animated loading skeletons, empty zero-state with filter reset, error retry state, paginated navigation, and direct navigation links to `/events/:id`.
  - *Event Filter Accuracy & Pagination:*
    - **Upcoming Filter:** Fetches active events and strictly filters `status === "published" && starts_at > now`. Ongoing events are strictly excluded.
    - **Ongoing Filter:** Fetches the complete active dataset (`upcoming=true` across pages if necessary) and filters `status === "published" && starts_at <= now && ends_at > now`. Accurately paginates and avoids false total counts or partial page claims.
    - **Featured "UP NEXT" Spotlight:** Strictly selects the earliest published event with `starts_at > now`. Already-started events are never labeled "UP NEXT". If no future event exists, the section is gracefully omitted.
    - **Capacity Wording:** Displays standardized "Unlimited Capacity" whenever `capacity` is null.
  - *Dhaka Timezone Handling:* All timestamps parsed as ISO 8601 and formatted consistently in `Asia/Dhaka` (+06:00 BST).

- **Event Details & Student RSVP ([`EventDetail.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/EventDetail.jsx)):**
  - *Reference:* `jnuverse_events/code.html` and `jnuverse_student_event_feedback/code.html`.
  - *Route:* `/events/:id` (public browsing, authenticated student RSVP).
  - *Design Features:* Asymmetric 12-column layout (7 cols left, 5 cols right), breadcrumb navigation back to discovery, neutral organizing club attribution ("Organized by <club>"), branded visual backdrop plate, full description with preserved formatting, host club spotlight card, and sticky logistics & RSVP sidebar.
  - *Student RSVP Registration (`POST /api/events/:id/register/`):*
    - Interactive confirmation modal before reservation.
    - Idempotent handling (201 Created or 200 OK).
    - Authoritative event state refresh via `eventsAPI.getById(id)` updating `registered_count`, `remaining_capacity`, and `is_registered: true`, with graceful fallback for network disruptions.
    - Confirmed attendance badge displaying: *"Your registration has been confirmed. We look forward to seeing you!"*.
  - *RSVP Cancellation (`DELETE /api/events/:id/register/`):*
    - Confirmation modal preventing accidental cancellations.
    - Idempotent 204 No Content response handling.
    - Authoritative event state refresh via `eventsAPI.getById(id)` and seat release.
    - Blocked after start time (`starts_at <= now`).
  - *Authentication & Role Handling:*
    - Anonymous visitors receive clear "Log in to register" prompt preserving target event destination.
    - Club operators receive clear non-student executive notice.
    - Students have full access to registration/cancellation when open.
  - *HTTP 409 Conflict Handling:* Renders exact backend conflict `detail` messages for full capacity ("This event is full."), closed registration ("Registration is closed because the event has started."), and post-start cancellation attempts.

- **Club Operator Event Creation & Editing ([`OperatorEventForm.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorEventForm.jsx)):**
  - *Reference:* `jnuverse_club_profile_management/code.html` and `jnuverse_events/code.html`.
  - *Routes:* `/operator/events/new` (create mode) and `/operator/events/:id/edit` (edit mode).
  - *Access Control:* Protected by `ProtectedRoute` restricted to `club_operator` role accounts.
  - *Design Features:* Asymmetric 12-column layout (7 cols form left, 5 cols real-time "Live Public Preview" mirror card right), breadcrumb trail, Plus Jakarta Sans typography, and responsive controls.
  - *Create Mode:* Calls `eventsAPI.create(payload)`; backend automatically initializes event as `draft` assigned to the operator's own club.
  - *Edit Mode:* Calls `eventsAPI.getById(id)` to prefill existing fields; calls `eventsAPI.update(id, payload)` on save. Enforces backend restrictions (cancelled or ended events are read-only with a descriptive alert banner).
  - *Field Specifications & Exact Names:*
    - `title`: Required text (max 200 characters with character counter).
    - `description`: Optional rich textarea with character counter.
    - `venue`: Required text (max 200 characters).
    - `starts_at` & `ends_at`: Required HTML `datetime-local` inputs evaluated strictly in `Asia/Dhaka` (+06:00 BST).
    - `capacity`: Numeric input with "Unlimited Capacity" checkbox sending `null`. On edit, validated against `registered_count`.
  - *Timezone Handling:* Conversion helpers (`isoToDhakaInput` and `dhakaInputToIso`) evaluate wall-clock values strictly in `Asia/Dhaka` using `Intl.DateTimeFormat` and submit explicit `+06:00` ISO 8601 strings.
  - *Validation & Error Mapping:* Comprehensive client-side validation with real-time field error clearance and automatic mapping of backend `400` validation errors and `409` conflict details.

- **Operator Event Management Workspace ([`OperatorEvents.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorEvents.jsx)):**
  - *Route:* `/operator/events` (protected for `club_operator` role).
  - *Design Features:* Editorial header with context description, "Create New Event" primary action (`/operator/events/new`), 5-card metric ribbon (Total Events, Live Published, Drafts, Completed, Total Attendees), search input (title/venue/description), lifecycle status filters (`All Events`, `Draft`, `Published`, `Completed`, `Cancelled`), responsive event management rows with status badges, capacity/fill gauges, and quick action ribbon.
  - *Complete Dataset Retrieval & Pagination:* Paginates across all pages of `GET /api/events/?mine=true` using the backend-supported maximum `page_size: 50`, removes duplicate IDs, and calculates metrics from the full dataset. Search, status tabs, and local page slicing operate on the complete deduplicated array. Publish, cancellation, manual refresh, and error retry trigger fresh multi-page API requests.
  - *Summary Metrics & Status Consistency:* The Completed summary metric, Completed filter tab, and status badges strictly use `status === "published" && (is_completed || ends_at <= now)`. Cancelled and draft events are never counted as completed simply because their scheduled end time has passed.
  - *Event Lifecycle & Management Actions:*
    - **View:** Direct link to public preview page (`/events/:id`).
    - **Edit:** Direct link to unified event editor (`/operator/events/:id/edit`). Locked for cancelled or completed events. Drafts with passed times remain editable so operators can update dates.
    - **Attendees:** Direct link to attendee roster (`/operator/events/:id/attendees`) with current registration count badge.
    - **Publish Action:** Interactive modal before publishing drafts (`POST /api/events/:id/publish/`). Explains public visibility, includes start-time-in-past warning guard, and triggers authoritative backend refresh.
    - **Cancel Action:** Interactive modal for permanent cancellation (`POST /api/events/:id/cancel/`). Warns of permanent irreversibility, confirms that existing student registrations remain recorded on the roster, and handles backend 409 conflict responses.

- **Operator Event Attendee Roster ([`OperatorEventAttendees.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorEventAttendees.jsx)):**
  - *Route:* `/operator/events/:id/attendees` (protected for `club_operator` role).
  - *Design Features:* Breadcrumb link back to Manage Events, event metadata header (title, host club, Asia/Dhaka schedule, venue, status badge), quick metric summary (Confirmed RSVPs, Venue Capacity, Remaining Seats), and tabular student roster with initials avatars, monospace student IDs, department, batch, formatted registration timestamps, and status badges.
  - *Pagination:* Supports backend DRF `EventPagination` (`page`, `page_size: 20`) with previous/next controls, page numbers, item range counts, and page loading overlays.
  - *Student Privacy Compliance:* Features a neutral privacy notice: *"Student email addresses and contact details are not displayed in this roster."* Strictly displays only serializer-confirmed fields (`id`, `student_id`, `name`, `department`, `batch`, `status`, `registered_at`).
  - *Status Badge Consistency:* Follows the identical lifecycle condition: Draft events remain labeled `Draft`, Cancelled events `Cancelled`, and only Published events with passed end time or `is_completed: true` display as `Completed`.
  - *Authorization Guard:* Catches backend 403 Forbidden responses ("Only this club's operator can do this.") and renders a dedicated access denied state with navigation back to `/operator/events`.

### 7. Week 5 Notices & Notifications (API Service Foundation & Navbar Bell)
The Week 5 API layer integrates club broadcast announcements, audience scoping (`public`, `followers`, `members`, `department`), in-app personal notifications, unread count polling, and mark-as-read actions:

- **Notices Service (`noticesAPI` in [`api.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/services/api.js)):**
  - `getAll(params)`: `GET /api/notices/` with query params `club` (slug), `mine` (boolean, operator only), `page`, `page_size`. Audience-scoped server-side filtering.
  - `getById(id)`: `GET /api/notices/<id>/` returning notice detail or 404 for unpermitted audience.
  - `create(payload)`: `POST /api/notices/` accepting `{ title, body, audience, department? }`. Publishes immediately (no drafts) and dispatches notifications automatically.
  - `update(id, payload)`: `PATCH /api/notices/<id>/` accepting `{ title?, body? }`. Audience and department are immutable post-creation.
  - `delete(id)`: `DELETE /api/notices/<id>/` returning 204 No Content. Cascades deletion to related notifications.

- **Notifications Service (`notificationsAPI` in [`api.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/services/api.js)):**
  - `getAll(params)`: `GET /api/notifications/` with query params `unread` (boolean), `page`, `page_size`. Chronological personal feed.
  - `getUnreadCount()`: `GET /api/notifications/unread-count/` returning lightweight `{ unread_count: N }` for header bell badge.
  - `markRead(id)`: `POST /api/notifications/<id>/read/` (idempotent mark-as-read preserving first `read_at`).
  - `markAllRead()`: `POST /api/notifications/read-all/` returning `{ updated: N }`.

- **Notification Bell & Poller ([`NotificationBell.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/NotificationBell.jsx)):**
  - *Dynamic Unread Badge:* Real-time unread count indicator (capped at `99+`) hidden when count is 0.
  - *Background Poller:* Periodic unread counter polling every 45s with tab visibility change detection (`document.visibilityState === 'hidden'` pauses polling; returning to visible triggers immediate fetch) and in-flight request guard (`isPollingRef`).
  - *Preview Popover Dropdown:* Displays latest 5 notifications with loading skeleton, empty state ("You're all caught up!"), and retryable error state.
  - *Optimistic Mark-as-Read & Deep Navigation:* Clicking an unread item immediately decrements the badge, updates read styling, sends `POST /api/notifications/<id>/read/`, and routes to the relevant entity (`/events/:id` for events, `/operator/members` or `/my-clubs` for memberships, `/clubs/:slug` with `state: { noticeId }` for notices via asynchronous `noticesAPI.getById(id)` resolution, with fallback to `/clubs`). If the request fails, changes are automatically rolled back to their exact snapshot and an error alert is presented without leaving an inconsistent unread badge.
  - *Account Switching & Concurrency Guard:* Tracks `currentIdentity` (`${id/email}:${role}`) paired with monotonic `generationRef` to instantly wipe stale notifications upon session changes, ignore lingering in-flight responses from prior accounts, and prevent older requests from resetting active polling guards. Listens to `notifications:updated` event for instant badge synchronization. Footer link navigates to `/notifications`.

- **Full Notifications Inbox ([`Notifications.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/Notifications.jsx)):**
  - *Route:* `/notifications` protected for authenticated users (`student`, `club_operator`).
  - *Server-Side Filtering:* `All` (read and unread) and `Unread` (`unread=true`) filter tabs with real-time backend counts.
  - *Server-Side Pagination:* 15 items per page with Previous/Next controls, total counts, and filter-preservation across page turns.
  - *Bulk & Individual Read Actions:* One-click "Mark all as read" button (`POST /api/notifications/read-all/`) with confirmation-first execution, and card/inline mark-as-read actions (`POST /api/notifications/<id>/read/`) with shared synchronous in-flight locking (`inFlightIdsRef`) and immediate Navbar bell synchronization via `notifications:updated`.
  - *Deep Navigation Mapping:* Routes `event_*` to `/events/:id`, `membership_update` to `/my-clubs` (student) or `/operator/members` (operator), `collaboration_update` safely to `/notifications`, and resolves `notice` club slug via `noticesAPI.getById(id)` to `/clubs/:slug` with `state: { noticeId }` (fallback `/clubs`).
  - *Stitch System UI States:* Loading pulse skeletons, custom empty states for "All" and "Unread", and action error banners with rollback protections.

- **Club Notice Board ([`ClubDetail.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/ClubDetail.jsx)):**
  - *Route:* `/clubs/:slug` (accessible to anonymous visitors, students, and club operators).
  - *Placement & Design:* Embedded within the 7-column main profile section directly beneath the "About This Society" overview card, preserving the sticky 5-column Student Viewport sidebar. Styled using Stitch tokens (`bg-surface-white`, `border-border-subtle`, `bg-surface-lavender`, `text-primary`).
  - *Backend Query:* Invokes `noticesAPI.getAll({ club: slug, page, page_size: 5 })` querying `GET /api/notices/?club=<slug>&page=...&page_size=5`.
  - *Audience Visibility & Scoping:* Strictly trusts DRF backend permissions with zero client bypass (`public` visible to all, `followers` visible to followers/members, `members` to approved members, `department` to matching department students, and operator seeing all club notices). Audience badges cleanly mapped (`Public`, `Followers`, `Club Members`, `Department: [Dept]` or `Department`).
  - *Timestamps:* Formatted explicitly in `Asia/Dhaka` (+06:00 BST) via `Intl.DateTimeFormat`.
  - *UI States:* Pulse skeleton loading cards (`NoticeSkeletons`), customized empty state (*"No announcements yet"* / *"This club hasn't published any notices yet. Check back later for updates."*), and isolated retryable error state that leaves the rest of the Club Detail page completely functional.
  - *Pagination:* Compact "Load More Announcements" button appending deduplicated records (`new Set(prev.map(n => n.id))`), hidden when only a single page exists.
  - *Notifications Inbox Integration:* Reads `location.state?.noticeId` or query params (`?notice=<id>`, `?notice_id=<id>`) to automatically scroll to and visually highlight the designated notice card with a highlighted badge and ring.
  - *Read-Only Scope:* Free of notice creation, editing, or deletion controls (reserved for Stage 5).

- **Operator Notice Management ([`OperatorNotices.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorNotices.jsx)):**
  - *Route:* `/operator/notices` (protected for `club_operator` role).
  - *Stitch-Inspired Design Alignment:* Built directly against official Stitch operator workspace references (`jnuverse_member_management_redesigned/code.html`, `jnuverse_club_operator_dashboard_minimal_redesign/code.html`, and `jnuverse_collaboration_requests_management/code.html`).
  - *Editorial Header:* Art-directed editorial layout featuring uppercase tracking-wider eyebrow badge (`YOUR CLUB COMMUNITY · OFFICIAL BROADCASTS`), dual-style headline (*"Manage your <span class="font-normal italic text-primary">announcements</span>"*), dynamic authenticated club context badge (`{clubName} · Official Dispatch`) with live pulsing blue beacon, and compact pill action buttons (`Refresh`, `Create New Notice`).
  - *Linear Metric Ribbon:* Replaced 4 bulky, disconnected dashboard cards with a single cohesive white ribbon (`p-4 sm:p-5`, `rounded-2xl`, hairline dividers `divide-x divide-border-subtle/70` on desktop, 2x2 grid on mobile). Displays 20-24px figures, 11px uppercase labels, and 10x10 soft lavender icon boxes for Total Announcements, Public Dispatches, Members & Followers, and Department Targeted notices, calculated 100% across the complete operator dataset.
  - *Unified Search & Segmented Filter Toolbar:* Integrated search input with clear button paired with 5 distinct audience filter pill tabs (`All`, `Public`, `Followers`, `Members`, `Department`). Each tab displays a live item count chip (`All (N)`, `Public (N)`, etc.) computing counts from the full deduplicated dataset.
  - *Notice Cards & Quiet Empty States:* Compact `rounded-2xl p-4 sm:p-5` cards with subtle hover shadow. Clean audience badges (`Public`, `Followers`, `Club Members`, `Department: [Dept]`), formatted Asia/Dhaka timestamps, direct preview links to public club board, and compact Edit/Delete actions. Removed noisy technical `UUID: ...` strings and replaced with informative audience scope metadata. Implemented quiet Stitch zero-state (`py-10 text-center`) and filter-mismatch state with a "Clear Filters" action.
  - *Compact Modal Dialogs:* Refined Create, Edit, and Delete modals to compact `max-w-lg` (`max-w-md` for delete), `rounded-2xl p-6` structures. Replaced harsh alert boxes with subtle Stitch policy strips. In Edit modal, audience and department scope are presented as a compact badge row.
  - *Data Retrieval & Concurrency:* Consumes `noticesAPI.getAll({ mine: true, page, page_size: 50 })` querying `GET /api/notices/?mine=true` with an automated multi-page retrieval loop, assembling the complete operator dataset into `allNotices` with ID deduplication and monotonic `generationRef` / `identityRef` request guards.
  - *Pagination Completeness, Honest Metrics & Safe Continuation:* Detects when the initial 20-page safety cap (1,000 notices) is reached while additional notices exist on the backend. When retrieval is incomplete, displays an unobtrusive warning: *"Showing the latest N of Total notices. Some older notices are not loaded."*, dynamically switches metric ribbon labels to honest loaded indicators (*"Loaded Notices"*, *"Loaded Public"*, *"Loaded Members & Followers"*, *"Loaded Department"*), dispatches a search & filter disclosure informing operators that older notices are excluded from search, and provides an explicit user-controlled *"Load More Records"* action fetching subsequent batches safely with in-flight concurrency locks. When full retrieval completes, normal *"Total Notices"* labels and states are automatically restored.
  - *Department Handling & Strict Validation:* Department options are loaded dynamically from `authAPI.getDepartments()`. On failure, displays an explicit error alert with an interactive Retry button. Department-targeted notice submission is disabled until valid department data is loaded. Switching away from the department audience immediately resets `department: ""` to avoid stale payload submission.
  - *Publish Notice Workflow:* Modal dialog validating title (max 200 characters) and body text, audience selector (`public`, `followers`, `members`, `department`), verified university department selection, immediate publication policy strip, and in-flight submission lock.
  - *Edit Notice Workflow:* Modal dialog allowing title and body modifications only per `NoticeUpdateSerializer`. Audience and department are strictly rendered as read-only immutable badges with governance policy notices.
  - *Delete Notice Workflow:* Modal confirmation identifying notice title and timestamp, explaining cascading student in-app notification deletion, and executing `DELETE /api/notices/:id/` with backend-confirmation-first (HTTP 204) list removal.
  - *Navbar Integration:* Updated operator center navigation pill to: `Overview` (`/dashboard`), `Explore Clubs` (`/clubs`), `Members` (`/operator/members`), `Events` (`/operator/events`), `Notices` (`/operator/notices`). Added secondary `Explore Events` link (`/events`) on desktop and mobile drawer to preserve public event discovery. Student navigation remains completely unchanged.

### 8. Week 6 Ratings & Collaboration (Stages 1, 2, 3, 4, 5, 6 & 7 Completed)
The Week 6 implementation integrates post-event attendee ratings (numeric 1–5 stars only, zero written comments), operator rating summaries with 1–5 distribution breakdowns, and inter-club collaboration requests with public partner listings:

- **Ratings Service (`ratingsAPI` in [`api.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/services/api.js)):**
  - `submitRating(eventId, rating)`: `PUT /api/events/:id/rating/` with `{ rating: 1-5 }`. Only registered attendees can rate, only for published/completed events, and within 7 days after `ends_at`. Returns updated Event object (`average_rating`, `rating_count`, `my_rating`).
  - `getMyRating(eventId)`: `GET /api/events/:id/rating/` returning `{ rating: number | null }` for the logged-in student.
  - `getRatingSummary(eventId)`: `GET /api/events/:id/rating-summary/` returning `{ average, count, breakdown: { "1": N, ... "5": N } }` for the owning club operator. Preserves individual student rating anonymity.

- **Collaborations Service (`collaborationsAPI` in [`api.js`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/services/api.js)):**
  - `getAll(params)`: `GET /api/collaborations/` supporting query params `box` (`sent` or `received`), `status` (`pending`, `accepted`, `rejected`, `cancelled`), `page`, `page_size`.
  - `getById(id)`: `GET /api/collaborations/:id/` returning collaboration details for involved clubs.
  - `create(payload)`: `POST /api/collaborations/` accepting `{ target_club, title, description?, event? }`. Enforces one pending request per club pair constraint (`409 Conflict`).
  - `accept(id)`: `POST /api/collaborations/:id/accept/` (target club operator only) transitioning request to `accepted` and creating partnership.
  - `reject(id)`: `POST /api/collaborations/:id/reject/` (target club operator only) transitioning request to `rejected`.
  - `cancel(id)`: `POST /api/collaborations/:id/cancel/` (requesting club operator only) transitioning pending request to `cancelled`.
  - `getPartners(clubSlug, params)`: `GET /api/clubs/:slug/partners/` (public endpoint) returning paginated accepted partner clubs.

- **Operator Collaboration Hub ([`OperatorCollaborations.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorCollaborations.jsx)):**
  - *Reference:* `jnuverse_collaboration_requests_management/code.html`.
  - *Route:* `/operator/collaborations`, protected by `ProtectedRoute` for role `club_operator`.
  - *Navigation:* Integrated in [`Navbar.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/Navbar.jsx) desktop pill navigation and mobile drawer.
  - *Overview Metrics:* 4 real-time metric cards derived from backend count responses (Incoming Total, Pending Inbound Action, Outgoing Sent, Accepted Partnerships).
  - *Segmented Tabs:* Incoming (`box=received`) vs. Outgoing (`box=sent`) with dynamic pending badge counter.
  - *Status Filters & Search:* All, Pending, Accepted, Declined, Cancelled filter chips alongside client-side query over loaded records.
  - *Action Controls & Lifecycle Enforcement:*
    - Incoming Pending: Accept Invitation (calls `collaborationsAPI.accept(id)` after modal confirmation) and Decline (calls `collaborationsAPI.reject(id)` after modal confirmation).
    - Outgoing Pending: Cancel Request (calls `collaborationsAPI.cancel(id)` after modal confirmation).
    - Finalized States (Accepted, Declined, Cancelled): Mutating actions hidden; status badge displayed.
  - *Slide-Over Detail Drawer:* Full collaboration brief sheet matching Stitch design, displaying partner club emblem, initiative scope, core statement, linked event with Dhaka date, protocol ID, and resolution timestamps.
  - *Deduplication & Safety:* `reqGenRef` and `identityRef` prevent cross-account leaks or stale response overwrites.
  - *Notifications Integration:* Handled naturally by backend notification service (`Notification.objects.create`); frontend refreshes data upon action completion without emitting duplicate alerts.

- **Propose Collaboration Modal ([`ProposeCollaborationModal.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/ProposeCollaborationModal.jsx)):**
  - *Reference:* `jnuverse_collaboration_requests_management/code.html`.
  - *Trigger:* Prominent `"Propose Collaboration"` CTA button in the header of [`OperatorCollaborations.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorCollaborations.jsx).
  - *Target Club Selection:* Dynamic selector populated from `clubsAPI.getAll({ page_size: 50 })`, strictly filtering out the operator's own club to prevent self-collaboration. Includes club monogram, name, slug, and selected recipient preview strip.
  - *Proposal Details:* Enforces required `title` (max 200 characters with live counter) and optional multiline `description` core brief statement.
  - *Optional Event Association:* Dynamic dropdown populated from `eventsAPI.getAll({ mine: "true", upcoming: "true", page_size: 50 })`, filtered strictly for published upcoming events owned by the operator's club per backend validation rules.
  - *Submission & Refresh:* Dispatches proposal via `collaborationsAPI.create(payload)`. On HTTP 201 Created confirmation, closes modal, displays toast confirmation, switches to the Outgoing (`sent`) tab, and refreshes the Sent list and overview metrics.
  - *Error Handling:* Comprehensive inline and banner mapping for HTTP 409 Conflict (duplicate pending request between clubs), HTTP 400 (field validation), and HTTP 403 (unauthorized). Entered data is preserved on recoverable errors.
  - *Accessibility & Responsive Design:* Full ARIA dialog semantics (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`), Escape key listener, click-outside dismissal, and mobile-friendly viewport scaling.

- **Student Event Rating Component ([`StarRating.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/StarRating.jsx)):**
  - *Reference:* `jnuverse_student_event_feedback/code.html`.
  - *Interactive Mode:* Exactly 5 selectable stars with hover preview, active scale effects, dynamic text label (`Rating: 5 / 5 — Excellent`), and full keyboard navigation (Arrows, Home, End, Space, Enter) with roving `tabIndex` and DOM focus shift.
  - *Read-Only Mode:* Displays aggregate scores (`value out of 5 stars`) with fractional fill representation across cards and headers.
  - *Accessibility:* ARIA radio group semantics (`role="radiogroup"`, `role="radio"`, `aria-checked`, `aria-label`), roving tabindex, `requestAnimationFrame` focus shifting, and screen reader announcements.

- **Operator Event Rating Breakdown Component ([`EventRatingBreakdown.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/EventRatingBreakdown.jsx)):**
  - *Prominent Average Score:* Displays verified numerical average (`4.5 / 5`) alongside consensus tier label and read-only `StarRating.jsx` representation.
  - *Total Rating Count:* Displays actual backend `count` (distinct from RSVP attendee numbers).
  - *5-Star Distribution:* Renders 5-tier breakdown (5 down to 1 stars) with tier label, count, percentage (`Math.round((count/total)*100)`), and horizontal progressbars (`role="progressbar"`).
  - *State Handling:* Clean loading skeleton, empty state ("No student ratings yet"), error alerts (401, 403, 404, network), and manual refresh control.
  - *Strict Privacy:* Aggregate metrics only. Individual student ratings, names, emails, IDs, and timestamps are strictly never fetched or displayed.
  - *Operator Workspace Integration:* Embedded as an expandable inline drawer in [`OperatorEvents.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorEvents.jsx) and attendee overview in [`OperatorEventAttendees.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/OperatorEventAttendees.jsx).

- **Public Partner Clubs Section ([`PartnerClubsSection.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/components/PartnerClubsSection.jsx)):**
  - *Reference:* Stitch Explore Clubs & Club Profile Management layout.
  - *Integration:* Embedded in [`ClubDetail.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/ClubDetail.jsx) left column directly below "About This Society" and above `#notice-board`.
  - *Public Endpoint:* Consumes `GET /api/clubs/:slug/partners/` via `collaborationsAPI.getPartners(clubSlug, params)` (`AllowAny` permission).
  - *Accepted Collaborations Only:* Displays only established, accepted collaborative partner clubs. Excludes pending, rejected, and cancelled requests.
  - *Card Display:* Uses verified fields (`name`, `@slug`, `logo` with fallback to stylized avatar, formatted `partner_since` date). No invented fields (no fake ratings, descriptions, or member counts).
  - *Navigation:* Card heading and "View Club" button link directly to `/clubs/:slug`.
  - *State Handling & Concurrency:* Loading skeleton, empty state ("No partner clubs yet"), retryable error state, non-destructive refresh error banner, and pagination support. Slug changes invalidate in-flight requests via `reqGenRef` and unmount safety via `isMountedRef`.

- **Event Detail Rating Integration ([`EventDetail.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/EventDetail.jsx)):**
  - *Header Summary Bar:* Integrated read-only aggregate rating indicator (`★ 4.3 (3 ratings)`) alongside schedule, venue, and capacity with strict numeric validation guards.
  - *Stitch Asymmetric Composition:* Embedded Academic Policy Card (*"Strict Single-Dimension Governance"*) in the 7-column primary section, and Student Event Rating Card (`#feedback-card`) in the 5-column sticky logistics section.
  - *Eligibility Guards:* Restricted to verified attendees (`is_registered === true`) for published, completed events (`status === "published"` and `is_completed === true` or `ends_at <= now`) within the 7-day post-event window. Draft and cancelled events are strictly non-rateable. Pre-fills previously saved ratings and enables updates.
  - *Post-Window & Non-Attendee States:* Renders read-only recorded rating if the 7-day window has expired, or aggregate attendee consensus for non-attendees / operators.
  - *Security & Privacy:* Zero written comments/text review fields. Individual ratings and student identities remain confidential from club operators. Concurrency protected via `generationRef` and composite identity tracking.

- **Explore Events Card Integration ([`ExploreEvents.jsx`](file:///Users/anikkhondokar/Desktop/Software/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/frontend/src/pages/ExploreEvents.jsx)):**
  - Integrated compact read-only aggregate rating chips (`★ 4.3 (3)`) in the featured event spotlight and event cards guarded by strict numeric checks (`Number.isInteger(event.rating_count) && event.rating_count > 0 && typeof event.average_rating === "number" && Number.isFinite(event.average_rating)`).

- **Stage 7 Final Quality Gates & Regression Audit:**
  - *Full Quality Gates:* Executed `npm run lint` (0 errors, 0 warnings) and `npm run build` (production Vite build cleanly compiled). Backend checks (`manage.py check`, `makemigrations --check --dry-run`) passed with 0 issues.
  - *Smoke Testing:* Executed non-mutating API checks covering public partner listing (200), operator received/sent list (200), student RBAC on operator endpoints (403), owning operator rating summary (200), non-operator rating summary RBAC (403), and student personal rating (200).
  - *Safe Ceiling Warnings:* Verified multi-page pagination loops for clubs (up to 1,000) and events (up to 500) with accessible loading limit warning notices if ceilings are exceeded.
  - *Readiness Classification:* **Implementation Complete & Verification Complete**; automated backend `pytest` runner blocked in current environment, and manual interactive browser QA is pending.

- **Post-Week 6 Cross-Week Audit (Weeks 1–6):**
  - Audited all Weeks 1–6 screens against the backend handoffs and fixed six defects: operator club resolution and full member/request pagination in `OperatorMembers.jsx`, full club pagination in `MyClubs.jsx`, `collaboration_update` notification routing, slug-based owner check and rejected/removed membership note in `ClubDetail.jsx`, and a student "My Registrations" tab in `ExploreEvents.jsx`.
  - Added the shared `fetchAllPages()` helper to `api.js`. Details and verification: [Week 6 Workflow §21](docs/workflow/WEEK_06_RATINGS_AND_COLLABORATION.md).

### 9. Week 7 Interests, Images, Reports & Dashboards (Stages 1–7 Completed)
Built against the Week 7 backend handoff and the Stitch exports (`jnuverse_student_dashboard_living_campus_experience`, `jnuverse_club_operator_dashboard_minimal_redesign`, `jnuverse_club_profile_management`, `jnuverse_reports_interface`). Full details: [Week 7 Workflow](docs/workflow/WEEK_07_REPORTS_AND_DASHBOARDS.md).

- **API services (`api.js`):** `interestsAPI`, `reportsAPI`, `dashboardAPI`, `clubsAPI.update / uploadLogo / deleteLogo`, `eventsAPI.uploadBanner / deleteBanner`; uploads send `multipart/form-data` through `putImage()` (the shared JSON default header would otherwise make Axios send `FormData` as JSON — verified 415 vs 200).
- **Logos, banners & club interests:** Stitch "Club Insignia & Logo" upload block on the club edit form and the event form (create mode uploads after the draft is created); logos on club cards, profile, My Clubs, Members and the navbar; banners on event pages, cards and operator rows; club interests editable and shown as tags. The obsolete `logo` field was removed from the club `PATCH`.
- **Student profile & interests:** `/profile` (account details + interests) and a skippable dashboard prompt when `has_interests` is false.
- **Student Dashboard:** Stitch "Living Campus" layout. Walkthrough screen 11 (Anik's choices): a personal hero in the home page's calm style ("Welcome back, Anik." with a "Batch 18 · CSE" chip, Explore clubs / My Clubs, as tall as the home hero, with personal shortcut pills from `GET /api/dashboard/student/`: the next registered event, events to rate, pending join requests and new notifications, each hidden when empty); sections in the most useful order: your next events → rate your recent events → "Your communities." → "Find your community."; "Your communities." are cover-photo cards with a status chip (Member / Request pending / Following) and the club's next event (one `GET /api/events/?upcoming=true` call); suggestion cards without "Verified" or "@handle"; plain words; "6:00 PM" times; "Tap a star" under the stars on a phone; the site footer.
- **Club Operator Dashboard:** Stitch minimal dashboard — metrics linked to management screens, inline membership approve/reject, next/recent events with ratings, public snapshot and quick actions; `/` and `/dashboard` choose the dashboard by role.
- **Content reports:** Report button on club and event pages (hidden for one's own club/events), `ReportModal` with reason/details validation and duplicate handling, and `/my-reports` built on the Stitch reports interface.
- **Fixes found during Week 7 QA:** operators now load `/api/auth/me/` after login so `user.club` is available immediately; operators can open their club profile from the navbar.
- **Quality gates:** ESLint 0 errors / 0 warnings, Vite production build passes, 21/21 role-permission API checks pass. Manual browser QA and populated dashboard checks are pending a demo-data re-seed.

### 10. Week 8 Five Analytical Reports (Stages 1–7 Completed)
Built against `WEEK_08_BACKEND_HANDOFF.md`. No Stitch analytics screens exist, so the pages reuse the Stitch operator-dashboard, reports-interface and student-dashboard patterns. Full details: [Week 8 Workflow](docs/workflow/WEEK_08_ANALYTICAL_REPORTS.md).

- **API services:** `analyticsAPI` (five reports; empty date filters dropped) and `eventsAPI.setAttendance`; shared formatters in `utils/format.js` ("—" for `null`).
- **Attendance marking:** checkboxes on the attendee roster across all pages; Save sends the full attended set; locked with a reason for drafts, cancelled and not-yet-started events.
- **Charts (`components/charts/`):** hand-built SVG/HTML following the data-viz method — palette validated with the method's script (brand `#2B34B9` fails the lightness band, so marks use `#444ED0`, `#E8692A`, `#00A383` and an indigo ordinal ramp), one axis only, thin marks, hover + keyboard tooltips, and a Chart/Table switch on every chart; render-checked.
- **Operator analytics (`/operator/analytics`):** one date filter row scoping report 5 (metrics, monthly registrations vs attended, best-rated event, per-event table) and report 3 (club vs club, own club highlighted, measure switch, full table).
- **Per-event reports (`/operator/events/:id/analytics`):** department participation and post-event rating, each showing the backend's `409` message when not yet available; linked from events, attendees, dashboard and analytics.
- **Student activity (`/my-activity`):** activity score hero, segmented breakdown and six stat cards with links.
- **Quality gates:** ESLint 0 / 0, Vite build passes, 31/31 role-permission checks. Browser QA pending; attendance is not seeded, so attendance-based figures stay 0 until attendance is marked.

### 11. Week 9 Integration & Testing (Stages 1–7 Completed)
Integration with the Week 9 backend (`d0cc389`), tested read-only against the shared database. Full details: [Week 9 Workflow](docs/workflow/WEEK_09_INTEGRATION_AND_TESTING.md); results: [Integration Test Report](docs/testing/INTEGRATION_TEST_REPORT.md).

- **Contract and roles:** `npm run audit:api` (64/64 operations used, 0 mismatches) and `npm run audit:roles` (30 operations × 4 identities, 120/120).
- **Resilience:** per-route error boundary, Not Found page, "waking up the server" / offline notices, session-expired notice with the right login page and full return URL (`npm run test:resilience`, 9/9).
- **Performance:** every page lazy-loaded; main chunk 846 kB → 255 kB; reload message after a new deployment.
- **Responsive and accessibility:** `npm run audit:responsive` (30 routes × 375/768/1024/1440 px); operator navbar and Members overflow fixed, labels on all search fields, 24 px tap targets, keyboard support in all 12 dialogs (`DialogA11y`).
- **Journeys:** `npm run test:journeys` compares 26 screen values with the API through the real login forms; `docs/testing/MANUAL_TEST_SCRIPT.md` covers the data-changing flows for the tester.
- **UML validation:** `docs/testing/UML_DIAGRAM_VALIDATION.md` (use case → screen → API; 4 wrong status codes, the collaboration related-event step, missing `ContentReport`).
- **Open:** backend request 7 (`attendance_rate` > 100 %); the manual script still has to be run on the local test stack.

### 12. Week 10 Finalization (In Progress)
Plan: [Week 10 Workflow](docs/workflow/WEEK_10_FINALIZATION_AND_DELIVERY.md). Demo showcase work runs alongside it (private plan in `docs/showcase/`, git-ignored because it holds team names and IDs).

- **Showcase Phase 1, placeholder text removed (2026-11-29):** no invented figures or claims are left on any screen. Removed "4,200+ students", "40+ guilds", "30+ clubs", "100% Council Synchronized", "Fall 2025" applications, fake member initials and the "Chartered", "Guild" and "Registrar" wording; footers no longer claim to be Jagannath University's own product. Club counts are now live (`hooks/useClubCount.js`). Explore Clubs takes each club's category from its interests (the old keyword match put most clubs under Technology), sorts "Newest" by creation date, and no longer shows invented department badges.
- **Showcase Phase 2, demo dataset (2026-11-29):** realistic data files in `backend/data/showcase/` (6 clubs, 21 students, 20 events and every kind of activity) for the `seed_showcase` command; registration page now suggests batch = ID year − 4 (`B22…` → 18).
- **Showcase Phase 3, logos and banners (2026-12-01):** 20 event banners are free Unsplash photos (Unsplash License; photographers credited in `backend/data/showcase/images/CREDITS.md`), 1600×900 JPEG; 6 clean flat club logos (icon and short name on the club colour). Both made by `scripts/showcase-images.mjs`.
- **Showcase Phase 4, `seed_showcase` (2026-12-01):** backend command that loads, reloads (`--fresh`) or removes (`--reset`) the whole showcase dataset; tested on a local database only (backend 418 passed, `test:journeys` 26/26 and `audit:roles` 120/120 with showcase accounts). Nothing written to the shared database yet.
- **Showcase Phase 5, live load (2026-12-01):** the live site now shows only the showcase data (6 clubs, 20 events, logos and banners in Supabase). Test scripts default to the showcase accounts (`DEMO_PASSWORD` required); `[DEMO]` prefix code removed. Live checks: `audit:api` 64/64, `test:resilience` 9/9, `test:journeys` 26/26, `audit:roles` 120/120.
- **Showcase Phase 6, walkthrough session 1 (2026-12-01):**
  - Club page shows the operator layout only to its own operator, and categories come from interests everywhere (`utils/clubCategory.js`).
  - Event page: correct closed-event states, "1 seat left", plain rating wording.
  - Explore Events: clear photos, ongoing → soonest → past order.
  - Friendly rate-limit and offline messages; invented privacy claims removed.
  - Registration needs a department choice and starts unticked; one-line phone header; larger tap targets.
  - 21 findings fixed; all suites pass.
  - Explore Clubs walkthrough (screen 6, Anik's choices): the hero shows the home page's 6 category tiles in two columns (wide screens only) instead of the overlapping floating tiles ("Research" and "Film & Media" had no club); no "@handle" (long ones ran off the card); no "6 Clubs" badge and no "Club at a glance" box (the featured club keeps its follower line); no "Verified" badges (every club gets it automatically at registration); the featured description sits on a stronger fade of the cover photo; the category chips wrap on a phone; every button has a hover (incl. the selected chip).
  - Club page walkthrough (screen 7, Anik's choices): no "Verified" label, pill, logo tick or tile, no "@handle" (also on partner cards) and no "Affiliation: Jagannath University"; the top label is the club's category. The right-hand card is cover, logo, name, members, followers, Follow club and Request Membership; the description and contact appear only in "About this club" (the card still previews them while the operator edits). New "Upcoming events" section: the club's next 3 published events (`GET /api/events/?club=<slug>&upcoming=true`), happening now first. On a phone the club card comes first (sticky on desktop only). "Society" wording became "club"; an unknown club shows "This club doesn't exist or has been removed."; Partner Clubs has no refresh button. **About this club** (Anik: "too ordinary"): a soft wash of the club's colour with a large faded club icon as a watermark (Anik: no top border), an icon in the club's colour, the first sentence of the description as a large lead line, interests as coloured chips with an icon each, and an "Email the club" button (`mailto:`). **Notice Board** is a timeline: a calendar-style date block per notice on a vertical line, the audience pill, "2 weeks ago" (exact time on hover), and "Read more" / "Show less" for long notices.
  - Events walkthrough (screen 8, Anik's choices): the seats line is plain words by state ("28 of 32 seats left", "Full · 12 registered", "No seat limit", "6 registered" once ended, nothing when cancelled); times without "BST" ("1:00 PM", all Dhaka time); a solid red "Cancelled" badge; the whole card opens the event (the "View Details" link is stretched over the card) and lifts on hover; no "Showing 12 of 19" line; the Ongoing tab's empty state says "Nothing is happening right now" with "See upcoming events". Card layout kept as it was (Anik).
  - Event page walkthrough (screen 9, Anik's choices): each thing said once. The top has the club (linked), status, title and one line "Mon, Nov 30 · 2:00 PM – 5:00 PM · place"; the photo has nothing written on it; the right card is **Registration** only ("28 of 32 seats left" with a bar, "Full", "No seat limit"; "6 students registered" once ended; only the message when cancelled) and comes right after the photo on a phone (CSS grid rows, sticky on desktop); the bottom "Organized by" card is gone. Plain words: "Registration", "Ratings", "from 2 students who attended", "All events", no "BST". Anik then asked for a fuller Registration card: a countdown chip ("Starts in 2 days", "Happening now", "Ended 4 days ago", "Cancelled"), date and time with the length ("3 hours") and the place, "Free · open to all JnU students. Registration closes when the event starts." and an **Add to calendar** button that downloads an `.ics` file (Google, Apple, Outlook; upcoming events only). `StarRating` (read-only) now draws part stars (4.5 = four and a half stars; it showed five). Solid red "Cancelled" badge.
  - Not Found walkthrough (screen 10): "We couldn't find that page." with the address and "The link may be old or mistyped. Here's where you can go instead:"; a main **Back to home** button (`/`: home for visitors, dashboard when signed in) and **Explore clubs** / **Events**; every button lifts on hover; the same footer as Home. `test-resilience` checks the new heading.
  - Profile walkthrough (screen 12, Anik's choices): **profile picture** from 12 drawn cartoon students (`public/avatars/m1–m6, f1–f6.svg`, made by `scripts/make-avatars.py`; `utils/avatars.js`, `components/Avatar.jsx`, initials when none) chosen in a picker on `/profile`, a short **bio** (160 characters) and **Change password** (`authAPI.updateProfile`, `authAPI.changePassword`). The picture shows in the navbar (students: picture only, no name or batch), the dashboard hero, the profile and the operator's Members list. Also: an icon on every interest chip (`utils/interestIcons.js`, shared with the club page), "You have unsaved changes.", a full-width Save on a phone, stronger hovers and the site footer.
  - Club page as a student (screen 13, Anik's choices): unfollow, withdraw request and leave club each ask first in a JnUVerse-styled popup (`components/ConfirmDialog.jsx`, replaces the browser's `window.confirm`; Escape and Cancel close it); the "Following" button reads "Unfollow" in red on hover; clear messages ("Request sent. Sports Club will review it.", "Your request was withdrawn.", "You left … ."); the same words as the dashboard ("Member", "Request pending", "Withdraw request"). Explore Clubs unfollow asks first too. Modern design (Anik): the popup is a centred card that pops in over a blurred backdrop (a bottom sheet on a phone) with the club's logo and an action badge and two full-width buttons; follow, unfollow, request, withdraw and leave messages use a new `components/Toast.jsx` (slides in at the top right, club logo with a status badge, bold title + short line, close button, 4-second countdown bar, closes itself; `.jv-toast-in` / `.jv-pop-in` / `.jv-countdown` in `index.css`, off for reduced motion). Explore Clubs shows the same toasts when following or unfollowing.
  - Event page as a student (screen 14): the Register and Cancel registration popups use the modern `ConfirmDialog` (event photo with a ticket / calendar badge, centred text, two full-width buttons, a bottom sheet on a phone); their text is unchanged, and the buttons say "Register" and "Cancel registration" instead of "Confirm RSVP" / "Yes, Cancel RSVP" (Anik: RSVP is not needed; the site says register everywhere else). `ConfirmDialog` gained `cancelLabel` and extra content (`children`, used for the date, time and place box).
  - My Clubs walkthrough (screen 15, Anik's choices): a hero banner in the home page style with the text centred and 13 club-type icons (code, robot, mic, camera, theatre, music, football, leaf, book, paint, volunteering, globe) floating behind it across the whole banner (`HERO_ICONS`, `anim-float-*`; fainter near the text; on a phone only two faint corner icons). The icons are **magnetic** (Anik): near the mouse they are pulled toward the cursor and grow a little, and glide back when it leaves (`useMagneticIcons` in `MyClubs.jsx`: one `requestAnimationFrame` per move, pull capped at 56 px, moves an outer wrapper so the float keeps running; off for touch and reduced motion); the "Details" button (same page as View Club) became the membership action: Leave club / Withdraw request / Request to join; unfollow, leave and withdraw ask first (`ConfirmDialog`); follow, request and the rest show the modern `Toast` (errors too, instead of `alert()`); no "Verified" or "@handle"; "Member", "Request pending", "Memberships"; hover on every button; site footer.
  - Operator dashboard (walkthrough screen 19, Anik's choices): same style as the student dashboard. A **hero banner** (the club's cover photo faded behind, or the lavender gradient) with the club logo **floating gently over a breathing glow** (`jv-logo-float`, `jv-breathe`), and a **"Club life" ribbon**: a frosted-glass lane along the bottom of the banner where the club's real items (next events, latest notices, recently rated events, mixed so the colours alternate) drift sideways at about 25 px a second (measured from the track), pausing on hover or focus (`ClubRibbon`, `jv-marquee`; a still, scrollable row for reduced motion), "Welcome back, <club>.", View public page / Edit profile and **to-do pills** (requests to review → `#requests`, collaborations to answer, next event, drafts); **four stat cards** with tinted icons (Members, Followers, Upcoming events with "N new registrations this week", Club rating) instead of six hairline tiles; the requests list with avatars, **Reject asks first** (`ConfirmDialog`) and results use the modern `Toast`; next / recent events as soft rows (wrap on a phone; "Create a new event" when the list is short); **Quick actions** as four colourful tiles (New event, Post a notice, Members, Edit profile) and the **public snapshot** as a mini club card with the cover photo. No "Verified" badge or "@handle"; plain words; site footer. "Edit profile" opens the club page straight in edit mode (`ClubDetail` reads `location.state.edit`).
  - Club page as the club's operator (walkthrough screen 20, Anik's choices): the "Club Status · Active · Read-only" card is gone (the lock note sits by the Club name field: "Only the JnUVerse admin can change the name"); plain words in the edit form (Logo, Cover photo, About the club, Contact email, Interests; no Editable / Public pills in `ImageUploadField`) and one save rule at the top ("Photos save as soon as you pick them. The description, contact email and interests save with Save changes."); the Student View preview shows non-clickable copies of Follow / Request Membership with a "Preview" note; on a phone the About card and form come before the preview (students keep the follow / join card first); "Unsaved changes" by Save, a "Discard your changes?" popup on Cancel and a browser warning before leaving with unsaved edits; site footer with the Streamline credit.
  - Members and requests (walkthrough screen 21, Anik's choices): three dashboard-style cards (Members, Departments "Most from …", Requests with *Review requests*); tabs "Members (n)" / "Requests (n)"; search, **sort** (Name, Newest first, Batch) and **Download CSV** (the list shown: name, student ID, department, batch, date; no emails; cells guarded against spreadsheet formulas); department chips wrap on a phone; rows with the student's picture, department and batch, "Member since" (approval date) or "Applied", and labelled buttons (Approve / Reject on requests, Remove on members); Reject and Remove ask first in the modern `ConfirmDialog` with the student; results show as `Toast`s with the student's picture (no more `window.confirm` or the old message bar); no Verified badge, no "Active" / "Enrolled Member" on every row; larger text (14–15 px rows, 12–13 px labels); site footer.
  - Manage events (walkthrough screen 22, Anik's choices): four dashboard-style cards (Events, Published, Drafts, Registrations); status tabs All / Published / Drafts / Ended / Cancelled that wrap on a phone; search; one row per event with its photo, status pill, date in Dhaka time without "BST" ("Mon, Dec 7, 2026 · 4:00 – 7:00 PM"), place and seats ("18 of 19 registered · 1 seat left"). Each row shows its **main action** (Publish a draft, Edit an upcoming event, Attendees after it ends), View, and a **More** menu (Edit, Attendees, Report, Ratings, Cancel event; closes on outside click and Escape). Publish and Cancel ask in the modern `ConfirmDialog` with the event photo ("RSVP" wording gone); results show as `Toast`s; no Locked pill, no Refresh button; larger text; site footer.
  - Event report and ratings panel (walkthrough screen 28, Anik's choices): sections **Who came** (cards Registered / Attended / Attendance, the top department line in an amber box "Most came from …: 4 of the 8 who came" beside **Download CSV** (no student names), and the department chart in **Anik's design** (from his picture): a rounded bar per department on a light track, filled to that department's attendance, with "4 of 4 · 100%" beside it and names that wrap) and **Ratings** (cards Average / Ratings "from 8 who came" / Response, the **rating window** line "Students who registered can rate until …" or "Rating closed on …" from `ends_at` + 7 days, and the spread of ratings); before an event ends one card says when the report opens and how many registered so far (no empty boxes). The rating graph is a **donut ring** (new `components/charts/RatingDistribution.jsx`; Anik chose it from three styles: stacked bar, dots, ring — `docs/showcase/walkthrough/28_rating_graph_option_a/b/c.png`): ORDINAL_5 colors, a small gap between segments, the average in the middle, a count and share per star level beside it, linked hover. `EventRatingBreakdown` (the panel on Attendees and Manage events) rewritten with the same ring, one privacy line ("You only see totals, never who gave which rating.") and **Full report**; no "Auditorium Consensus", "Rating Tier", "Audience Share", "Strict Privacy Safeguard" or Refresh. Attendees: after an event starts the Seats left card says "Registration closed" (it said "Students can still register"). Plain words, statuses Ended / Happening now / Upcoming, text 13–15 px, site footer.
  - Analytics (walkthrough screen 27, Anik's choices): plain words (sections "Your club" and "How your club compares", short help lines, statuses Ended / Happening now / Upcoming / Cancelled; no "Report 5/3", "Fill rate" → "Seats filled", no "Per-event reports" button: each event links to its report); one date filter card (pills with hover on the selected one, a line saying which events are counted); four dashboard-style cards; **Registered and attended by month** as grouped columns (new `components/charts/GroupedColumnChart.jsx`: validated SERIES colors, ≤ 24 px columns with a 2 px gap, 4 px rounded data ends, a tooltip per month, legend + table view) with the note that attendance only counts ended events; best rated event card; the events list as a table on wide screens and small cards on a phone, with **Download CSV** (formula-safe); the comparison bar chart shows each club's hand-drawn logo (`BarChart` takes a `leading` node; logos from `GET /api/clubs/`) and a **rank line** ("You're 1st of 6 clubs for registrations.", equal values share a place). `ChartFrame` restyled for every report (rounded card, 13 px text, Chart / Table pills with hover). Text 13–15 px; site footer.
  - Test browser clean-up (2026-12-06): `scripts/lib/cdp.mjs` now deletes its throwaway Chrome profile on `close()` and when a script exits; 547 leftover profiles (17 GB) had filled Anik's disk.
  - Collaborations (walkthrough screen 26, Anik's choices): title "Collaborations" with **Propose a collaboration**; four dashboard-style cards (Received, Waiting for you, Sent, Partners); a **Your partner clubs** strip (logos and "Partners since …" from `GET /api/clubs/{slug}/partners/`); Received / Sent tabs, chips All / Waiting / Accepted / Declined / Cancelled (wrap on a phone), search and a **Sort** dropdown; one card per request with the other club's **hand-drawn logo** (the request's mini club has no logo, so it is taken from `GET /api/clubs/`; no backend change), "From …" / "To …" linking to its club page, a plain status ("Waiting for you", "Waiting for their answer", Accepted, Declined, Cancelled), the linked event and "Sent … · Answered …". Accept / Decline / Cancel request ask in `ConfirmDialog` with the club's logo and say what really happens (the other club's operator is told; accepting lists both clubs as partners and can't be undone); **Details** is a popup with both logos (no "Protocol Registry ID"); results as `Toast`s; a 409 (answered meanwhile) reloads the list. **ProposeCollaborationModal** rewritten: the club is picked from **logo cards** (a club with a request waiting either way is greyed out: one waiting request per pair), title, optional details and one of your published upcoming events; "Discard this request?" on closing with typed text. No Verified badges, BST, Refresh or "loaded records"; larger text; site footer.
  - Notices (walkthrough screen 25, Anik's choices): title "Notices" with **New notice** (no eyebrow, club pill or Refresh); four dashboard-style cards (Notices, Everyone, Followers & members, Department); search and chips that wrap on a phone; **Sort** dropdown (Newest first / Oldest first); notice cards in **design A** (Anik chose it from three: `docs/showcase/walkthrough/25_notice_card_option_a/b/c.png`): a date tile like the club page's board, a **hand-drawn audience chip** (Everyone, Followers & members, Members only, or the short department "CSE students" instead of the full name three times), "Dec 1, 2026 · 7:07 PM" (no BST) with a hand-drawn clock and **"Edited …"** when `updated_at` is more than a minute after `created_at`; **View on club page** (was Preview; "View" on a phone), Edit and Delete with hand-drawn eye, pencil and bin. Four more Freehand drawings in `src/assets/handIcons.js` (`time-clock-circle`, `delete-bin-2`, `view-eye-1`, `edit-pencil`, used through the names `hand_clock`, `hand_bin`, `hand_eye`, `hand_pencil`). One popup for New and Edit: **audience cards** with the same hand-drawn icons that say who can see it, a line saying who gets a notification (follower and member counts from `GET /api/clubs/{slug}/`; a department notice notifies every student in it), a department picker, and a **live preview** of the club-page card; Edit locks the audience and says students won't be notified again; closing with unsaved text asks "Discard this notice?". Delete asks in `ConfirmDialog`; results as `Toast`s; all notices load once (`fetchAllPages`) and show 20 at a time; text 13–15 px; site footer.
  - A new club's first login (walkthrough screen 31, Anik's choices): the dashboard says **"Welcome to JnUVerse, <club>."** while nothing is set up (no logo, cover, description, interests, events or notices), otherwise "Welcome back"; a **Get your club ready** checklist (Add a logo, Add a cover photo, Write a description, Pick interests, Create your first event, Post your first notice) ticks itself from the real club data, links to the right place (the club page opens in edit mode for the profile steps), shows a small **progress ring** ("2/6") and hides when all six are done (it appears only once the club's notices and events have loaded, so a set-up club never sees it flash); Analytics with no events shows one card "Your analytics start after your first event" with New event; the operator's Members box on the club page says "See your members and answer requests to join."
  - Event page as an operator (follow-up to screen 24, Anik): the "Club Operator Workspace" box became **"Your club's event"** with a plain line per status (draft: only you can see it; upcoming: students register here; ended / cancelled: can't be changed) and the club's tools (*Edit event* while it can still change, *Attendees* and *Report* once published). Another club's operator only sees "You're signed in as a club, so you can't register" (before, any operator saw an Edit button that the backend would refuse). No *Add to calendar* on a draft.
  - Attendees and attendance (walkthrough screen 24, Anik's choices): plain words and times (no RSVP / BST / "Privacy Notice"; "Mon, Nov 30, 2026 · 2:00 – 5:00 PM"; "Ended" as on Manage events); top row Ratings / Report / View event (wraps on a phone; View event opens in the **same tab**, because a sign-in without "Remember me" lives in one tab's `sessionStorage` and a new tab opened signed out, found by Anik); three dashboard-style cards (Registered, Attended "5 of 6 · 83% came", Seats left); each student's **picture** (`avatar` on `GET /api/events/{id}/registrations/`, added by Anik and logged in `backend/FRONTEND_REQUIREMENTS.md`); **search** by name or ID and **All / Attended / Absent** chips; **Download CSV** (the list shown, no emails, formula-safe); before an event starts the Attended column is hidden and one line says when marking opens; unsaved ticks show a **bar at the bottom** (Undo / Save attendance), a browser warning, and "Leave without saving?" on any app link (capture-phase click listener, since the app uses `BrowserRouter`); results as `Toast`s; the whole list loads once (all pages) and pages 20 at a time on the page; larger text; site footer.
  - New / edit event (walkthrough screen 23, Anik's choices): plain words ("New event" / "Edit event"; sections Details, Photo, When and where, Seats; "Times are Dhaka time", no BST / UTC; "Unlimited seats"; short tips instead of "Event Lifecycle Guidelines"); one line on when the photo saves (new: with the event; edit: straight away); "Unsaved changes" note, a "Discard your changes?" popup on Cancel and a browser warning; **quick length** buttons (1 / 2 / 3 hours, All day = 9 AM – 5 PM); the preview is the students' event card (photo, club, date, place, seats; no fake link); **Save and publish** for new events and drafts (after a popup; if publishing fails the draft is kept and the toast says why); after saving you land on Manage events with a toast (`navigate(..., { state: { toast } })`, read once by `OperatorEvents`); larger text; site footer.
  - **Hand-drawn icons, trial** (screen 19, Anik): `components/HandIcon.jsx` draws a Streamline Freehand icon (CC BY 4.0, 30 drawings bundled in `src/assets/handIcons.js`, no outside requests) for one of our Material Symbols names and falls back to the Material icon when there is no good drawing. Tried on the operator Overview, then **rolled out to the whole platform** (Anik): every icon tile that is a picture (stat and info tiles, section headers, empty and error states, notice and collaboration tiles, notification types, guide and hero icons, the floating icons on the auth pages and My Clubs hero, the category tiles beside the heroes) is now a **white tile with a coloured hand-drawn icon** (`utils/iconTile.js`: `WHITE_TILE`, `textOnly`). Unchanged on purpose: the JnUVerse logo marks, icon buttons (close, menu, sign out, bell, back, approve / reject), club-logo stand-ins, icons on photos or dark gradients, and small icons inside buttons, pills and inputs. Credit "Icons by Streamline" (CC BY 4.0) as one small link in the site footer (Anik: keep it clean; not in the side navbar or drawer).
  - **Operator side navbar** (screen 19, Anik: the top bar was too crowded): the operator top bar keeps only Overview, Explore Clubs and Events (public) plus the reports flag, bell, club logo and sign out; the club tools (Members, Manage events, Notices, Collaborations, Analytics) are in `components/OperatorSidebar.jsx`, a left side navbar under the top bar on every page an operator visits, headed by a gradient "Club tools / Manage your club" title (just the icon when collapsed). « shrinks it to an icon rail (names on hover), » opens it again, remembered in `localStorage` (`jv-op-sidebar-collapsed`); from 1024 to 1279 px it is always the rail. Pages make room through the `op-sidebar` / `op-sidebar-collapsed` body classes (`index.css`, padding on `#root > div`), so no page changed. The club logo at the top right has a centred round hover on wide screens (it was a lopsided pill). Phones and tablets: the menu button opens `OperatorDrawer` (JnUVerse mark at the top), a drawer from the left (Browse, Club tools, Account, Sign out; closes on Escape, outside tap or a link).
  - Explore Clubs as a student (walkthrough 6b, Anik's choices): the hero is now a soft lavender **banner** like My Clubs (about 430 px on desktop; it was 244 px of loose text) with the six category tiles inside, **magnetic** to the mouse (shared `hooks/useMagnetic.js`, also used by My Clubs). For signed-in students the featured panel is **"Picked for you"**: a club they don't follow or belong to that shares the most of their interests ("Shares your interests: …"; visitors still see the most-followed club). A **Show: All / Following / My clubs** switch filters the grid, cards that share an interest get a **"Matches your interests"** tag, and the featured **"Request to join"** really sends the request (popup + toast; "Member" / "Request pending" chips otherwise). Same words everywhere ("View club", amber "Request pending"); the "Running a club at JnU?" strip is for visitors only; site footer; a made-up fallback description on the featured panel became "No description yet.".
  - Notifications walkthrough (screen 16, Anik's choices): the page groups notifications under Today / This week / Earlier (as Stitch); short times everywhere ("3d ago", then "Nov 26", exact time on hover, no "BST"); a "View notice →" / "View event →" / "View My Clubs →" link on each so it's clear the row opens something; the club name on its own line above the title ("Robotics & Automation Club" / "Lab access for members this week"), also in the bell dropdown, so titles are no longer cut off. Shared helpers in `utils/notificationText.js`.
  - My Activity walkthrough (screen 17, Anik's choices): the activity score is now an **animated ring** (`components/charts/ActivityRing.jsx`, Anik asked for a more modern graph than the segmented bar) with the score in the middle and a legend that prints each part's amount and share; hovering a part or its legend row lifts it, dims the rest and shows its numbers in the middle (keyboard focus too; the draw-in is off for reduced motion). Beside it, **your level** (Getting started 0–4, Active 5–9, Very active 10+), a meter with "N more points to …" and **one tip** picked from the student's own numbers (no club yet → join one; events waiting → rate them; no registration → find events; attendance under 50 % → go to the events you registered for). "Rate recent events" and the tip's "Rate now" open `/dashboard#rate-events`; the dashboard now scrolls to a `#section` link once it has loaded. The link is hidden when nothing is waiting for a rating (count from `dashboardAPI.student()`). Site footer. The line above the heading says "Your activity report" (Anik dropped "Report 4": students never see the other reports).
  - My Reports walkthrough (screen 18, Anik's choices): one **"How reports work"** card says the rules once (only you see them; the club isn't told and never sees who sent it; the team reviews and updates the status; can't be edited or withdrawn, doesn't hide anything; once per club or event) instead of four privacy lines; the count tiles, `REP-…` codes, "1 Record" badge and "HTTP 500" pill are gone; the list is titled "Your reports". Each report shows **progress steps** (Received → Under review → Resolved / Dismissed, current step highlighted) with one line on what that step means, and **Sent / Updated dates** (`updated_at`, new in the reports API); a **"What the statuses mean"** card explains the four statuses. Wide screens show a table-like list, phones one card per report; friendly empty state with Explore clubs / Browse events. Modern cards (Anik): each report is its own card tinted by status (lavender in progress, mint resolved, grey dismissed) with a faint watermark icon, a glassy progress panel with the status pill and dates, and a lift on hover; "How reports work" is a deep blue gradient card with each rule in a glassy tile; the status guide shows each status as its coloured pill; site footer; the selected flag icon in the navbar has a hover.
  - Club cover photo: shown on the club page, the Explore Clubs featured panel and the home page; operators upload, replace or remove it in Edit Profile (`clubsAPI.uploadCover` / `deleteCover`).
  - New public home page for visitors at `/` (`pages/Home.jsx`: hero, popular clubs, upcoming events, "How JnUVerse works"); the login and registration pages link to it ("Just looking? Browse clubs and events").
  - Home page walkthrough (screen 5, Anik's choices): no counts anywhere. The hero says what a visitor can do ("Follow clubs · Register for events · Verified JnU students" as small pills), and the side category tiles show short examples ("Robotics, programming") on the home page and the student dashboard (`components/HeroTiles.jsx`; `useClubInterestCounts` removed). Calmer hero: the soft lavender gradient of the registration picture cards, a bigger two-line heading and evenly lined-up side tiles. Less crowded: the "Step 1–3" block (it repeated the hero) and the extra "Already have an account?" line are gone, club cards show only the first sentence of the description, and blocks have more space between them. At the end, "How JnUVerse works." has two cards: **For students** (4 steps, "Join as a student") and **For club operators** (4 steps, "Register your club" / "Sign in"); it replaces the "Running a club at JnU?" strip. The navbar shows no "Student Portal" pill to visitors.

---

## 9. Implementation Status Matrix

| Module / Feature | Planned Week | Frontend Status | Backend API Status | Reference Documentation |
|:---|:---:|:---:|:---:|:---|
| **Project Foundation & Audit** | Week 1 | **Completed** | **Completed** | [Week 1 Workflow](docs/workflow/WEEK_01_REPOSITORY_AUDIT_AND_DESIGN_FOUNDATION.md) |
| **Authentication & Login UI** | Week 2 | **Completed** | **Completed** | [Week 2 Workflow](docs/workflow/WEEK_02_AUTHENTICATION_AND_LOGIN_UI.md) |
| **Club Discovery & Memberships** | Week 3 | **Completed** | **Completed** | [Week 3 Workflow](docs/workflow/WEEK_03_CLUB_DISCOVERY_AND_MEMBERSHIP.md) |
| **Events & RSVP Registration** | Week 4 | **Completed** (Re-verified in the post-Week 6 audit; "My Registrations" tab added) | **Completed & Verified** | [Week 4 Workflow](docs/workflow/WEEK_04_EVENTS_AND_REGISTRATION.md) |
| **Notices & Notifications** | Week 5 | **Completed** (Implementation complete; authenticated runtime QA, backend automated tests and owner-side deployment remain pending) | **Completed & Verified** | [Week 5 Workflow](docs/workflow/WEEK_05_NOTICES_AND_NOTIFICATIONS.md) |
| **Ratings & Collaboration** | Week 6 | **Completed** (Stages 1–7 Finalized: Implementation & verification complete; manual browser QA pending) | **Completed & Verified** (Contracts verified via source inspection & live API smoke tests; pytest runner blocked locally) | [Week 6 Workflow](docs/workflow/WEEK_06_RATINGS_AND_COLLABORATION.md) |
| **Reports & Dashboards** | Week 7 | **Completed** (Stages 1–7; lint, build and API checks passed; browser QA pending demo re-seed) | **Completed & Verified** (181 backend tests passing) | [Week 7 Workflow](docs/workflow/WEEK_07_REPORTS_AND_DASHBOARDS.md) |
| **Five Analytical Reports** | Week 8 | **Completed** (Stages 1–7; lint, build and 31-check API matrix passed; browser QA pending) | **Completed** (see `WEEK_08_BACKEND_HANDOFF.md`) | [Week 8 Workflow](docs/workflow/WEEK_08_ANALYTICAL_REPORTS.md) |
| **Integration & End-to-End Testing** | Week 9 | **Completed** (Stages 1–7: contract 64/64, roles 120/120, resilience 9/9, journeys 26/26, responsive audit, UML validation — [test report](docs/testing/INTEGRATION_TEST_REPORT.md); manual write-flow QA pending) | **Delivered** (`d0cc389`; requests 7–9 open) | [Week 9 Workflow](docs/workflow/WEEK_09_INTEGRATION_AND_TESTING.md) |
| **Finalization & Production Delivery** | Week 10 | **In progress** (plan of 7 stages; showcase Phase 1 done: placeholder text removed) | **Delivered** (`b0d68f0`: rate limits, production hardening, security review, demo runbook; requests 7–9 fixed) | [Week 10 Workflow](docs/workflow/WEEK_10_FINALIZATION_AND_DELIVERY.md) |

---

## 10. Weekly Workflow Documentation Directory

Detailed implementation notes, acceptance criteria, verified test commands, and files changed for each development stage are preserved in:

- [Week 1: Repository Audit & Design Foundation](docs/workflow/WEEK_01_REPOSITORY_AUDIT_AND_DESIGN_FOUNDATION.md)
- [Week 2: Authentication, Registration & Login UI](docs/workflow/WEEK_02_AUTHENTICATION_AND_LOGIN_UI.md)
- [Week 3: Club Discovery, Profiles & Memberships](docs/workflow/WEEK_03_CLUB_DISCOVERY_AND_MEMBERSHIP.md)
- [Week 4: Events & Registration](docs/workflow/WEEK_04_EVENTS_AND_REGISTRATION.md)
- [Week 5: Notices & Notifications](docs/workflow/WEEK_05_NOTICES_AND_NOTIFICATIONS.md)
- [Week 6: Ratings & Collaboration](docs/workflow/WEEK_06_RATINGS_AND_COLLABORATION.md)
- [Week 7: Reports & Dashboards](docs/workflow/WEEK_07_REPORTS_AND_DASHBOARDS.md)
- [Week 8: Analytical Reports](docs/workflow/WEEK_08_ANALYTICAL_REPORTS.md)
- [Week 9: Integration & Testing](docs/workflow/WEEK_09_INTEGRATION_AND_TESTING.md)
- [Week 10: Finalization & Delivery](docs/workflow/WEEK_10_FINALIZATION_AND_DELIVERY.md)

---

## 10. Backend Handoff Reference

The consolidated backend API contract and handoff document is located at:  
👉 **[`backend/FRONTEND_REQUIREMENTS.md`](../backend/FRONTEND_REQUIREMENTS.md)**  
And weekly handoff specifications are located in:  
👉 **[`backend/docs/frontend-handoff/`](../backend/docs/frontend-handoff/)**
