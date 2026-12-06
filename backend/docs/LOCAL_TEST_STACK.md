# Local test stack — step by step (Windows and macOS)

Goal: run the backend on **your own computer** with its **own empty PostgreSQL database**, so you can test uploads, approvals, attendance and reports without touching the shared Supabase database.

You need: PostgreSQL installed and running (the same one `pytest` already uses), the backend `venv`, and Node for the frontend.

**Which section do I follow?** Windows: the steps below. macOS: jump to **macOS version** at the end of this file. Only the shell commands differ; the `python manage.py ... --settings=config.settings_local` lines are identical on both.

Every backend command below ends with `--settings=config.settings_local`. That flag is what points Django at the local database. **Never leave it out**, or the command uses the shared Supabase database.

---

## Part A. One-time setup

### Step 1. Create the empty local database
Pick one way.

**Way 1, pgAdmin:** open pgAdmin, right-click *Databases*, *Create*, *Database*, name it `jnuverse_local`, Save.

**Way 2, PowerShell:**
```
psql -U postgres -c "CREATE DATABASE jnuverse_local;"
```
(If `psql` is not found, use Way 1.) Enter your postgres password when asked.

### Step 2. Open the backend folder with the venv on
```
cd "E:\JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities\backend"
venv\Scripts\activate
```
You should see `(venv)` at the start of the line.

### Step 3. Tell Django your postgres password (only if it is not `postgres`)
The defaults are user `postgres`, password `postgres`, host `localhost`, port `5432`. If yours differ, set them (this window only):
```
$env:LOCAL_DB_PASSWORD="your-password"
```
Other optional names: `LOCAL_DB_USER`, `LOCAL_DB_PORT`, `LOCAL_DB_NAME`.

### Step 4. Check that you are on the LOCAL database (important)
```
python manage.py shell --settings=config.settings_local -c "from django.conf import settings; d=settings.DATABASES['default']; print(d['HOST'], d['NAME'])"
```
It must print: `localhost jnuverse_local`. If it prints anything else (like a supabase address), stop.

### Step 5. Create the tables
```
python manage.py migrate --settings=config.settings_local
```

### Step 6. Add the demo data
```
python manage.py bootstrap_local_demo --settings=config.settings_local
```
It prints "Local demo ready". This imports the sample student records, creates the operator `club1@example.com`, and seeds the `[DEMO]` clubs, events, students, attendance and ratings.

---

### Step 6b. Or: a realistic copy of the showcase data (optional)

The live demo uses the showcase data (six clubs, 19 students, three months of activity, logos and banners). To get the same on your machine, on the **local** database only:
```
python manage.py seed_showcase --fresh --settings=config.settings_local
```
The password for every showcase account comes from `--password` or the `SHOWCASE_PASSWORD` environment variable (ask Anik; it is never written in the repo). It is also the backup if the live site is down on demo day (`DEMO_RUNBOOK.md`).

## Part B. Every time you want to test

### Terminal 1, backend
```
cd "E:\JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities\backend"
venv\Scripts\activate
python manage.py runserver --settings=config.settings_local
```
Leave it running. Check it works: open http://127.0.0.1:8000/api/health/ in the browser. You should see `{"status": "ok", ...}`.

### Terminal 2, frontend
```
cd "E:\JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities\frontend"
npm run dev
```
Make sure `frontend\.env` contains `VITE_API_BASE_URL=http://127.0.0.1:8000`. Open http://localhost:5173 and log in.

### Logins (password for all: `Str0ng-Pass-123`)
| Who | Login |
|---|---|
| Main club operator (JnU Research Society) | `club1@example.com` |
| Other demo club operators | `democlub1@demo.jnuverse.test` to `democlub5@demo.jnuverse.test` |
| Students | `demo1@demo.jnuverse.test` to `demo5@demo.jnuverse.test` |

Anything you change (uploads, approvals, attendance, reports) stays in your local database only.

### Run the frontend automated tests (Terminal 3)
With the backend and frontend running:
```
cd "E:\JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities\frontend"
$env:CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run test:resilience
npm run audit:api
```
All 9 resilience checks should print `PASS`.

---

## Part C. Reset or start over

Restore the demo data to its original state (keeps your database):
```
python manage.py seed_demo_events --reset --settings=config.settings_local
python manage.py seed_demo_events --settings=config.settings_local
```
Start completely fresh: stop the server, delete the database (pgAdmin: right-click `jnuverse_local`, Delete; or `psql -U postgres -c "DROP DATABASE jnuverse_local;"`), then repeat Part A from Step 1.

Uploaded images are saved in `backend\media_local\` (ignored by git).

---

## Problems and fixes
| Message | Meaning and fix |
|---|---|
| `password authentication failed for user "postgres"` | Wrong password. Do Step 3. |
| `database "jnuverse_local" does not exist` | Do Step 1. |
| `connection refused` / `could not connect` | PostgreSQL is not running. Start the PostgreSQL service. |
| `settings_local only works with a LOCAL PostgreSQL` | `LOCAL_DB_HOST` is set to something that is not localhost. Clear it. |
| `Club/operator not found` when seeding | You skipped `bootstrap_local_demo`. Run Step 6. |
| Frontend shows the real (Supabase) data | The backend was started without `--settings=config.settings_local`. Stop it and restart with the flag. |

Backend automated tests are separate: `python -m pytest` (from `backend\`) creates and removes its own temporary database each time.

---

## macOS version (zsh / Terminal)

Same steps as Part A and B. Only these commands change.

**Install and start PostgreSQL (once):**
```
brew install postgresql@16
brew services start postgresql@16
createdb jnuverse_local
```
Homebrew creates a superuser named after your Mac login, with no password. Tell Django to use it (do this in every new Terminal window before the backend commands):
```
export LOCAL_DB_USER="$(whoami)"
export LOCAL_DB_PASSWORD=""
```

**Backend (Terminal 1):**
```
cd /path/to/JnUVerse--A-centralized-platform-for-University-clubs-and-student-activities/backend
source venv/bin/activate
export LOCAL_DB_USER="$(whoami)"
export LOCAL_DB_PASSWORD=""
python manage.py shell --settings=config.settings_local -c "from django.conf import settings; d=settings.DATABASES['default']; print(d['HOST'], d['NAME'])"   # must print: localhost jnuverse_local
python manage.py migrate --settings=config.settings_local
python manage.py bootstrap_local_demo --settings=config.settings_local
python manage.py runserver --settings=config.settings_local
```
(`migrate` and `bootstrap_local_demo` are needed only the first time.)

**Frontend (Terminal 2):** `cd .../frontend`, `npm run dev`. **Tests (Terminal 3):** `npm run test:resilience` works as is, because the script's default Chrome path is the macOS one. Reset commands in Part C are the same.
