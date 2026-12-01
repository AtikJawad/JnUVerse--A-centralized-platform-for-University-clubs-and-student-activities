# Showcase Phase 2 — Dataset (Backend Handoff)

**Author:** Anik Khondokar · **Date:** 2026-11-29  
**Status:** Data files added; nothing loaded into any database yet (that is Phase 4 locally, Phase 5 live).

---

## 1. What changed

| Path | Type | Purpose |
|---|---|---|
| `backend/data/showcase/students.csv` | New | 21 student records: 6 team members (batch 18) and 15 invented students (batches 19–21). 19 get accounts; 2 team members stay on the valid-student list only, so registration can be shown live |
| `backend/data/showcase/clubs.json` | New | 6 invented clubs with operator logins, descriptions, interests and 20 nested events |
| `backend/data/showcase/activity.json` | New | Follows, memberships, registrations and attendance, ratings, notices, collaborations, reports, and the rule for notifications |
| `frontend/src/pages/Register.jsx` | Changed (frontend) | Batch suggested from the student ID as **year − 4** (`B22…` → 18, `B25…` → 21); the field starts empty and must be filled |

No model, migration, endpoint or existing backend file changed.

## 2. File format (what `seed_showcase` will read)

**`students.csv`** — `key,student_id,full_name,email,department,batch,interests,registered`
- `department` must be a value of `apps.accounts.constants.DEPARTMENT_CHOICES`.
- `interests`: `;`-separated names of the 13 seeded interests; empty allowed.
- `registered`: `yes` → a `ValidStudentRecord` + `User` + `StudentProfile`; `no` → only the `ValidStudentRecord`.
- IDs follow `B<yy><dept><roll>`; batch = `yy − 4`. Invented students use rolls 901–999.
- Emails: `firstname.lastname.b<batch>@student.jnu.ac.bd` (login names only; JnUVerse sends no email).

**`clubs.json`** — `clubs[]`: `key, name, operator_email, contact_email, description, interests[], logo, cover (added in Phase 6), events[]`.
- Event: `key, title, description, venue, start, duration_hours, capacity (null = unlimited), status (published | draft | cancelled), banner`.
- `start` is relative to the moment the seed runs: `{"day": -21, "time": "15:00"}` (Asia/Dhaka) or `{"hours_from_now": -1}`.
- `logo` / `banner` are paths under `backend/data/showcase/images/` (Phase 3).

**`activity.json`** — all references use the keys above.
- `follows {club: [students]}`, `memberships {club: {approved|pending|rejected|removed|left: [students]}}`.
- `registrations {event: {registered, attended, cancelled}}`, `ratings {event: {student: 1–5}}`.
- `notices[]` (`audience` public | followers | members | department, `days_ago`), `collaborations[]` (`from`, `to`, `status`, optional `event` owned by `from`), `reports[]` (`club` or `event`, `reason`, `status`).

## 3. Rules the data respects (checked by script, 0 errors)

- Registrations only on published or cancelled events, never over capacity; none on the draft.
- Attendance only on events that have started; attended ⊆ registered.
- Ratings only by registered students who attended, only on ended published events, 1–5. Older events' ratings were given inside the 7-day window at the time.
- One membership row per student and club; one report per reporter and target (DB constraints).
- A collaboration's linked event belongs to the requesting club.

## 4. Sizes

6 clubs · 21 student records (19 accounts) · 6 operators · 20 events (10 ended, 1 happening now, 7 upcoming, 1 cancelled, 1 draft) · 37 follows · 38 memberships · 128 registrations · 44 ratings · 9 notices · 4 collaborations · 4 reports.

## 5. Password

All showcase accounts share one password. It is **not** in the repository; `seed_showcase` will take it as `--password`. Ask Anik for it.

## 6. Verification

- Dataset check script: 0 errors (references, departments, interests, ID/batch, email format, capacity, attendance, ratings, duplicates).
- Frontend: `eslint` 0 problems, `vite build` passes; batch fill tested in headless Chrome (`B220305047` → 18, `B250412907` → 21, empty by default).
