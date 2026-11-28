# JnUVerse

**A Centralized Platform for University Clubs & Student Activities**
Jagannath University (JnU), Bangladesh — Software Engineering course project.

> Status: **Week 10 of 10: Finalization and delivery** — all planned features are built.  
> - **Backend:** accounts and student verification, clubs and memberships, events and registration, attendance, notices and notifications, ratings, collaboration, content reports, dashboards, five analytical reports, club logo and event banner uploads, rate limiting. 64 API operations (see `docs/api/openapi.yml`, served at `/api/docs/`).  
> - **Frontend:** all screens integrated and tested (Week 9 integration test report in `frontend/docs/testing/`).  
> - **Frontend Primary Guide:** [`frontend/FRONTEND_README.md`](frontend/FRONTEND_README.md) | [10-Week Workflow Logs](frontend/docs/workflow/)  
> - **Backend Handoffs:** [`backend/FRONTEND_REQUIREMENTS.md`](backend/FRONTEND_REQUIREMENTS.md) | [Weekly Handoff Docs](backend/docs/frontend-handoff/)  
> - **Final docs:** [Security review](backend/docs/SECURITY_REVIEW.md) | [Demo runbook](backend/docs/DEMO_RUNBOOK.md) | [Local test stack](backend/docs/LOCAL_TEST_STACK.md)  

---

## 1. Project Description

JnUVerse is a centralized web platform, built specifically for Jagannath
University, that connects students with verified university clubs and the
activities those clubs organize. It brings club discovery, membership
(follow/join), event publishing and registration, notifications, club
collaboration, and post-event rating feedback into one system.

The system defines two system-level roles:

1. **Student**
2. **Club Officer / Club Operator** — exactly one authorized account per
   club for system-level club operations (executive-committee titles like
   President or Secretary are informational only, not separate system roles)

### Updated requirements (10-week plan)

- There is **no University Admin role**. A club is considered **verified
  as soon as its account is successfully created** — there is no separate
  admin approval step.
- **Student verification**: Student ID + email must match a valid JnU
  student record stored in the database (records imported by the team;
  implemented in Week 2).
- **Event feedback is rating-only** — no written comments.
- **Five analytical reports** are implemented (Week 8): department-wise
  participation, post-event rating, club vs club, student activity, and a
  club's own report. Operators mark event attendance to feed them.
- Clubs can upload a **logo** and events a **banner** (images are stored in
  Supabase Storage; the database keeps only the file path).

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite + JavaScript + Tailwind CSS + ESLint |
| Backend | Python + Django + Django REST Framework |
| Database | PostgreSQL, hosted on **Supabase** (images in Supabase Storage) |
| API | REST API, documented with OpenAPI/Swagger |
| Authentication | JWT with Role-Based Access Control (RBAC) |
| Version Control | Git + GitHub |
| Architecture | Modular monolith |

## 3. High-Level Architecture

```
React + Vite (frontend)
        |
        v
Django + Django REST Framework (backend API)
        |
        v
Supabase PostgreSQL (hosted database)
```

The React frontend **never** connects to PostgreSQL/Supabase directly — it
only ever calls the Django/DRF API, which is the sole owner of the database
connection and all business logic.

The backend is a **modular monolith**: a single Django project, internally
organized into independent apps by business domain (`accounts`, `clubs`,
`events`, `notifications`, `feedback`, `collaborations`, `reports`), rather
than separate microservices.

## 4. Repository Structure

```
JnUVerse/
│
├── backend/                 # Django + DRF API
│   ├── manage.py
│   ├── config/               # Django project settings, root URLs, WSGI/ASGI
│   ├── apps/
│   │   ├── accounts/          # Users & the two system roles
│   │   ├── clubs/             # Clubs, membership, Club Operator workflow
│   │   ├── events/            # Event creation, browsing, registration
│   │   ├── notifications/     # MVP notification audiences
│   │   ├── feedback/          # Post-event ratings (rating-only)
│   │   ├── collaborations/    # Club-to-club collaboration requests
│   │   ├── reports/           # Reporting inappropriate clubs/events
│   │   ├── dashboard/         # Student and operator dashboards
│   │   └── analytics/         # The five analytical reports
│   ├── requirements.txt
│   └── .env.example           # copy to .env locally — never commit .env
│
├── frontend/                # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── pages/              # Route-level pages
│   │   ├── layouts/            # Shared page layouts
│   │   ├── services/           # API client / fetch wrappers
│   │   ├── hooks/               # Custom React hooks
│   │   ├── context/             # React context providers
│   │   ├── utils/               # Helper functions
│   │   └── assets/              # Images, icons, static assets
│   ├── package.json
│   └── .env.example
│
├── docs/
│   ├── requirements/          # Requirement Engineer's deliverables
│   ├── uml/                   # UML Designer's diagrams
│   ├── database/              # Database Designer's ERD/schema docs
│   ├── ui/                    # UI Designer's wireframes/mockups
│   └── weekly-progress/       # Weekly progress documentation
│
├── .gitignore
├── README.md
└── LICENSE
```

## 5. Setup & Run Instructions

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+ and pip
- A Supabase project (for the hosted PostgreSQL database)
- Git

### Backend (Django + DRF)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# then edit .env with your real Supabase DB credentials and a real
# DJANGO_SECRET_KEY — never commit this file

python manage.py migrate
python manage.py import_student_records data/student_records_sample.csv   # sample list; keep the real list out of git
python manage.py runserver
```

Optional demo data: `python manage.py seed_demo_events` (`--reset` removes it again; add
`--allow-remote` when the database is not local). To work without touching the shared
database, use the local stack: [`backend/docs/LOCAL_TEST_STACK.md`](backend/docs/LOCAL_TEST_STACK.md).

Production needs `DJANGO_DEBUG=False` and a real `DJANGO_SECRET_KEY` (the app refuses to start
otherwise); see [`backend/docs/SECURITY_REVIEW.md`](backend/docs/SECURITY_REVIEW.md) section 7.

The API will be available at `http://127.0.0.1:8000/`. A basic health-check
endpoint is available at `http://127.0.0.1:8000/api/health/`.

### Frontend (React + Vite)

```bash
cd frontend
npm install

cp .env.example .env
# defaults to VITE_API_BASE_URL=http://127.0.0.1:8000, adjust if needed

npm run dev
```

The app will be available at `http://localhost:5173/`.

### Both together
Run the backend and frontend commands above in two separate terminals. The
placeholder homepage will show whether the frontend can successfully reach
the backend's health-check endpoint.

### Running tests
```bash
cd backend
pip install -r requirements-dev.txt
# local PostgreSQL only; defaults: user postgres, password postgres, localhost:5432
# override with TEST_DB_PASSWORD / TEST_DB_PORT / TEST_DB_USER if needed
python -m pytest
```
The backend suite covers every module, database constraints, concurrent last-seat
registration, the four end-to-end user journeys, rate limiting, and a sweep that
calls every route with invalid input and asserts no server error. Frontend checks:
`cd frontend && npm run audit:api` (contract) and `npm run test:resilience`.


## 6. Development Plan & Current Status

The project follows the **10-week development plan** (`10_week_development_plan.pdf`):

| Week | Focus |
|---|---|
| 1 | Project foundation |
| 2 | Database design & authentication (models, migrations, registration, login, JWT, student verification, diagrams) |
| 3 | Clubs & memberships |
| 4 | Events & registration |
| 5 | Notices & notifications |
| 6 | Ratings & collaboration |
| 7 | Reports (inappropriate club/event) & dashboards |
| 8 | Five analytical reports |
| 9 | Integration & testing |
| 10 | Finalization & delivery |

**Delivered (all weeks):** the full feature set listed in the status block at the top, with
the frontend integrated against all 64 API operations.

**Known limitations** (details in `backend/docs/SECURITY_REVIEW.md`): no password reset or
email notifications, logout does not revoke tokens, no executive-committee feature,
no moderation interface for content reports (Django admin only).

## 7. Team & Roles

Responsibilities come from the team's role matrix.

| Member | Course role | Responsibility |
|---|---|---|
| Tahmida Aziza | Requirement Engineer | Requirements, use cases, documentation |
| Md Sohag | Database Designer | ERD, schema, relationships |
| Lutfun Nahar | UML Designer | Use Case, Class, Activity, Sequence diagrams |
| Md Jahid Hasan | UI Designer | Wireframes, UI/UX consistency |
| Anik Khondokar | MVC Coder (Frontend) | React/Vite implementation |
| Atik Jawad | MVC Coder (Backend, Database) | Django/DRF, APIs, business logic |
| Sheak Noor Muhammad Nabil | Tester | Test cases, integration testing, validation |


