# JnUVerse Live Demo Runbook

For the showcase demo on the live site, using the **showcase data** (`seed_showcase`: six clubs, 19 students plus two left unregistered, three months of activity). The step-by-step script and the logins are kept privately by Anik (`docs/showcase/DEMO_SCRIPT.md` and `DEMO_ACCOUNTS.md`, not in the repo); ask him for them. This page has no passwords on purpose: the repo is public.

## 1. Before the demo

**Reload the showcase data 1–2 days before** (Anik decides, from `backend/` with the production `.env`):
```
python manage.py seed_showcase --fresh --allow-remote
```
It removes the showcase data and loads it again, with dates relative to the moment it runs:
- the Arduino Basics Bootcamp ended the day before (students can rate it for 7 days after it ends);
- the Introduction to ROS Seminar started an hour before (attendance can be marked; "Happening now" only shows for 2 hours, so load about an hour before if that should be visible);
- the Robo Soccer Challenge has 18 of 19 seats taken (the last seat is taken live).

**Platform team account for `/admin/`** (only with Anik's and Atik's go-ahead; the showcase data has none):
```
DJANGO_SUPERUSER_PASSWORD='<strong password>' python manage.py createsuperuser --noinput --email <team email>
```

**Wake the server.** Open `https://jnuverse-a-centralized-platform-for.onrender.com/api/health/` two minutes before starting. The first request after idle can take up to a minute.

**Open the app** at `https://jnuverse.vercel.app` only (preview URLs will not work: CORS only allows this domain).

**Three windows:** a normal window (visitor, then student), a private window (club operator), a second browser on the backend's `/admin/` (platform team). All logged out, zoom 100 %.

## 2. The demo (about 15 minutes)

| Part | Who | What it shows |
|---|---|---|
| A | Visitor | Home, Explore Clubs, a club page, Events |
| B | New student | Registration with the student ID and university email check; choosing interests |
| C | Student | Dashboard, rating an ended event, following a club, asking to join, taking the last seat, notifications, My Activity (report 4) |
| D | Club operator | Approving and rejecting join requests, publishing a draft (the student's notification arrives), marking attendance, a members-only notice, accepting a collaboration |
| E | Club operator | Analytics (reports 5 and 3) and one event's report (reports 1 and 2) |
| F | New club | Registering a club and its first sign-in with the get-started checklist |
| G | Student + platform team | Reporting an event, reviewing it in `/admin/`, the student seeing "Under review" |

Several records are kept untouched in the showcase data so these steps can be done live (one unregistered student, two waiting join requests, a draft event, a waiting collaboration, an unrated event). Do not use them before the demo.

## 3. If something goes wrong

| Symptom | Fix |
|---|---|
| Page spins for a long time at the start | Render is waking up; wait up to a minute, or open `/api/health/` first. |
| "Too many attempts. Please wait N seconds" | The sign-in limit (10 per minute per account); wait, use another window meanwhile. |
| A live step was already done (seat taken, request answered) | Someone used the site after the reload: say what would happen and move on, then reload again before the next run. |
| Nothing to rate, or the ROS seminar not started yet | The data is older or newer than planned; reload (section 1). |
| Images do not load | Check Render has `USE_SUPABASE_STORAGE=True` and the `SUPABASE_*` variables, and the bucket is public. |
| The live site is down | Use the local copy: `LOCAL_TEST_STACK.md`, then `seed_showcase --fresh --settings=config.settings_local`. |

## 4. After the demo

Rehearsals and the demo write to the database (registrations, ratings, approvals, a new club, a report). Reload with `seed_showcase --fresh --allow-remote` to restore the showcase data; accounts made outside the showcase data stay: the platform team account, and **a club registered live** (club names must be unique, so a rehearsal should use a different club name than the demo, or delete that club in `/admin/` afterwards). A student registered live from the showcase list (e.g. Tahmida) is removed by the reload and can register again.
