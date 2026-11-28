# JnUVerse Live Demo Runbook

Names below come from the demo seed command. Exact numbers and dates depend on when you seed, so **rehearse after re-seeding** and trust what you see on screen over this page.

## 1. Before the demo

**The day before, then again one hour before.** From `backend/`, with the production `.env`:
```
python manage.py seed_demo_events --reset --allow-remote
python manage.py seed_demo_events --allow-remote
```
This only touches `[DEMO]` data. Dates are relative to the moment you run it, so run it again if the demo is more than a few days later.

**Wake the server.** Open `https://jnuverse-a-centralized-platform-for.onrender.com/api/health/` two minutes before starting. The first request after idle can take up to a minute.

**Open the app** at `https://jnuverse.vercel.app` (preview URLs will not work: CORS only allows this domain).

## 2. Logins
| Who | Login | Password |
|---|---|---|
| Student 1 to 5 | `demo1@demo.jnuverse.test` … `demo5@demo.jnuverse.test` | `Demo-Pass-12345` |
| Club operators (Robotics, Debate, Photography, Cultural Forum, Sports) | `democlub1@demo.jnuverse.test` … `democlub5@demo.jnuverse.test` | `Demo-Pass-12345` |
| Research Society operator | `club1@example.com` | `Str0ng-Pass-123` |
| New student registration | any ID and email listed in `backend/data/student_records_sample.csv` | choose one |

On the **local stack** every account uses `Str0ng-Pass-123`.

## 3. Walk-through (about 12 minutes)

**A. Visitor, no login (1 min)**
Explore Clubs and Events as a visitor. Point out search and that private pages are protected.

**B. Student journey: demo1 (3 min)**
1. Log in as demo1. Show the dashboard: upcoming events, events waiting for a rating, suggested clubs, notifications bell.
2. Open **[DEMO] Rated Workshop** and give it a rating (rating only, no text).
3. Open an upcoming event and register. Show the remaining capacity drop.
4. Log in as demo5. Follow a suggested club and request membership: status becomes **Pending**.

**C. Operator journey: democlub1, Robotics Club (4 min)**
1. Log in as democlub1. Show the dashboard and any **pending membership request** (create one first as a student if none exists).
2. Approve it. Show that the member list has student ID, name, department and batch but **no email**.
3. Create an event, publish it, and show demo1's notification bell receive it.
4. Open **Attendance** on an event that has started and mark who attended.
5. Open **Collaborations**: accept a pending request if one exists (send one from another club's operator beforehand); show the accepted partner.
6. Upload a club logo and an event banner (use a small JPEG or PNG under 2 MB). Show it appears on the club page.

**D. Analytical reports: democlub1 (3 min)**
1. **Department participation** and **Post-event rating** for *Rated Workshop* (an ended event with attendance marked).
2. **Club vs club**: all clubs side by side (events launched, registration rate, attendance, rating).
3. **My club report**: monthly trend and per-event table (attendance, ratings, monthly trend).
4. As demo1: **Student activity** report (clubs joined, events attended, ratings given, activity score).

**E. Safety talking points (1 min)**
- Two roles only; operators cannot act on another club's data (try it: you get "forbidden").
- Rate limiting: repeated wrong logins return "too many attempts" for about a minute.
- Content reporting: as demo1, report a club; reports are stored for review in Django admin.

## 4. If something goes wrong
| Symptom | Fix |
|---|---|
| Page spins for a long time at the start | Render is waking up; wait up to a minute, or open `/api/health/` first. |
| Dashboards show 0 upcoming or 0 to rate | Demo dates expired. Re-seed (section 1). |
| "Too many attempts, try again in a minute" | The login rate limit; wait about a minute. |
| Images do not load | Check Render has `USE_SUPABASE_STORAGE=True` and the `SUPABASE_*` variables, and the bucket is public. |
| Data looks changed after rehearsal | Rehearsal writes (ratings, approvals, uploads) persist; re-seed to restore. |

## 5. After the demo
Re-seed to restore the original demo data. Any real accounts you created (for example a student you registered live) stay in the database.
