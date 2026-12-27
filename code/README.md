# CampusFind: Campus Lost and Found (Python version)

A Flask web app where students look for lost items and claim them, and the
Lost & Found Office manages items and claims. It uses the same Supabase
database as the live website: https://neu-campus-lost-and-found.vercel.app

## Run it

You need Python 3.10 or newer. In this folder:

    python -m pip install -r requirements.txt
    python app.py

Open http://127.0.0.1:5000

## Try it without the internet or a password (demo mode)

PowerShell:

    $env:DEMO = "1"; python app.py

macOS / Linux:

    DEMO=1 python app.py

| Role | Email | Password |
|---|---|---|
| Student | student@example.com | student-demo |
| Admin | the `ADMIN_EMAIL` in `config.py` | admin-demo |

These accounts exist only in demo mode.

## Test it

    python -m pytest

## Files

| File | What it does |
|---|---|
| `app.py` | Web pages, login, permissions |
| `models.py` | Rules: checking input, searching, counting |
| `supabase_store.py` | Reads and writes the real database |
| `demo_store.py` | Made-up data for demo mode and tests |
| `config.py` | Settings |
| `templates/`, `static/` | What the pages look like |
| `database/schema.sql` | Tables and security rules |
| `tests/test_app.py` | Automatic tests |
