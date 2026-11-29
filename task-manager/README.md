# Task Manager

A task management web application built with Python Flask, MySQL and vanilla
HTML/CSS/JavaScript.

**Status:** Phase 5 — hardening and deployment. All features are complete:
registration/login/logout, the user-scoped task CRUD API, and the dashboard that
loads, filters, creates, edits and deletes tasks. Phase 5 adds required secrets,
production configuration, security headers, JSON API errors, a schema bootstrap
script and deployment instructions.

## Project structure

```
task-manager/
├── app.py              # App factory, page routes, auth API, security headers
├── auth.py             # login_required decorator
├── config.py           # Environment-driven configuration; fails fast if unsafe
├── db_helpers.py       # Parameterized user and task queries
├── tasks.py            # Task CRUD API blueprint at /api/tasks
├── requirements.txt    # Python dependencies (includes gunicorn)
├── Procfile            # web: gunicorn app:app
├── .env.example        # Template for local environment variables
├── .gitignore          # Ignores .env, __pycache__/ and venv/
├── README.md
├── db/
│   ├── schema.sql      # users and tasks tables (CREATE TABLE IF NOT EXISTS)
│   └── init_db.py      # Applies schema.sql using the DB_* env vars
├── static/
│   ├── css/style.css   # Shared styling
│   └── js/
│       ├── auth.js     # Login/register/logout form logic
│       └── tasks.js    # Dashboard: load, filter, create, edit, delete
└── templates/
    ├── login.html
    ├── register.html
    └── dashboard.html
```

## Requirements

- Python 3.9 or newer
- MySQL 8.0 or a MySQL-compatible server (local, or hosted)

## Local setup

1. **Create and activate a virtual environment**

   ```bash
   cd task-manager
   python3 -m venv venv
   source venv/bin/activate        # Windows: venv\Scripts\activate
   ```

2. **Install the dependencies**

   ```bash
   pip install -r requirements.txt
   ```

3. **Create your environment file**

   ```bash
   cp .env.example .env
   ```

   Then edit `.env` and set `DB_PASSWORD` plus a real `SECRET_KEY`:

   ```bash
   python -c "import secrets; print(secrets.token_hex(32))"
   ```

   The app refuses to start while `SECRET_KEY` is empty or still the placeholder
   from `.env.example`.

4. **Create the database and tables**

   ```bash
   mysql -u root -p < db/schema.sql
   ```

   Or, using the same `DB_*` variables the app reads (works locally and on a
   host, and is safe to run repeatedly):

   ```bash
   python db/init_db.py
   ```

5. **Start the app**

   ```bash
   python app.py
   ```

   The server runs at <http://127.0.0.1:5000>.

## Environment variables

| Variable      | Default       | Purpose                                                        |
| ------------- | ------------- | -------------------------------------------------------------- |
| `APP_ENV`     | `development` | `production` enables secure cookies and requires `DB_PASSWORD`  |
| `DEBUG`       | `false`       | Flask debug mode; ignored (always off) when `APP_ENV=production`|
| `SECRET_KEY`  | *(required)*  | Signs the session cookie; startup fails if missing/placeholder  |
| `DB_HOST`     | `localhost`   | MySQL host                                                      |
| `DB_PORT`     | `3306`        | MySQL port                                                      |
| `DB_USER`     | `root`        | MySQL user                                                      |
| `DB_PASSWORD` | *(empty)*     | MySQL password; required when `APP_ENV=production`              |
| `DB_NAME`     | `task_manager`| Database name                                                   |
| `DB_SSL`      | `false`       | `true` encrypts the database connection (hosted MySQL usually)  |

`FLASK_ENV=production` is accepted as a fallback for `APP_ENV`, for hosts that
only set that variable.

## Endpoints

| Method | Path                  | Purpose                                                    |
| ------ | --------------------- | ---------------------------------------------------------- |
| GET    | `/`                   | Dashboard; redirects to `/login` when not signed in         |
| GET    | `/login`              | Login page                                                 |
| GET    | `/register`           | Registration page                                          |
| GET    | `/health`             | Checks that a MySQL connection can be opened               |
| POST   | `/api/auth/register`  | Create a user from `{name, email, password}`               |
| POST   | `/api/auth/login`     | Log in with `{email, password}`; writes the session        |
| POST   | `/api/auth/logout`    | Clear the session                                          |
| GET    | `/api/auth/me`        | Current user `{id, name, email}`, or `401`                 |
| GET    | `/api/tasks`          | The user's tasks, newest first                             |
| POST   | `/api/tasks`          | Create a task from `{title, description?, status?}`        |
| GET    | `/api/tasks/<id>`     | One task, or `404`                                         |
| PUT    | `/api/tasks/<id>`     | Update sent fields only (`title`, `description`, `status`) |
| DELETE | `/api/tasks/<id>`     | Delete the task, or `404`                                  |

Every task route requires a session and is scoped to `session["user_id"]`, so a
task belonging to another user returns `404` rather than leaking its existence.
`status` must be `pending`, `in_progress` or `done`.

API errors are always JSON (`{"error": "..."}`), including `404` and `405` for
unknown paths and methods, so the frontend never has to parse an HTML error page.

## Testing the API by hand

```bash
# Auth: register, log in, check the session, log out
curl -i -X POST http://127.0.0.1:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@example.com","password":"secret123"}'

curl -i -c cookies.txt -X POST http://127.0.0.1:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","password":"secret123"}'

curl -i -b cookies.txt http://127.0.0.1:5000/api/auth/me

# Tasks: create, list, update, delete
curl -i -b cookies.txt -X POST http://127.0.0.1:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Write the report","description":"Due Friday"}'

curl -i -b cookies.txt http://127.0.0.1:5000/api/tasks

curl -i -b cookies.txt -X PUT http://127.0.0.1:5000/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}'

curl -i -b cookies.txt -X DELETE http://127.0.0.1:5000/api/tasks/1

# Unauthenticated API call (expect 401 JSON)
curl -i http://127.0.0.1:5000/api/tasks
```

## Security

- Security headers on every response: `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, and
  `Content-Security-Policy: default-src 'self'; style-src 'self'`. The pages use
  no inline styles or scripts, so no `'unsafe-inline'` allowance is needed.
- Session cookie: `HttpOnly`, `SameSite=Lax`, and `Secure` when
  `APP_ENV=production` (which requires HTTPS).
- Passwords are stored as werkzeug PBKDF2 hashes, never in plain text.
- Every SQL query uses bound parameters, and task queries always include
  `user_id = %s`.
- All user text in the dashboard is inserted with `textContent`, never
  `innerHTML`.

## Deploying to Render

1. **Create a MySQL-compatible database.** Use Render's MySQL-compatible
   database offering if available on your plan, or a hosted MySQL provider
   (for example Aiven or PlanetScale). Note its host, port, user, password and
   database name.
2. **Create a Web Service** from this repository. Render reads `Procfile`, so
   the start command is `web: gunicorn app:app`. If you prefer to set it
   manually, use `gunicorn app:app` in Settings → Start Command.
3. **Set the environment variables** in the service's Environment tab:

   ```
   APP_ENV=production
   SECRET_KEY=<output of the secrets.token_hex command>
   DB_HOST=<database host>
   DB_PORT=<database port, usually 3306>
   DB_USER=<database user>
   DB_PASSWORD=<database password>
   DB_NAME=<database name>
   DB_SSL=true
   ```

   Do not set `DEBUG`. It is ignored in production regardless.
4. **Deploy**, then **run the schema script once** from the service's Shell:

   ```bash
   python db/init_db.py
   ```

   It is safe to run again later; it only creates missing tables.
5. **Check it** at `https://<your-service>.onrender.com/health`. The health check
   path `/health` can also be set in the service settings. Open `/register` to
   create the first account.

The app refuses to boot with a missing `SECRET_KEY`, or with `APP_ENV=production`
and an empty `DB_PASSWORD`, so a misconfigured deploy fails loudly instead of
running insecurely.

## Known limitations

- **No password reset.** A forgotten password cannot be recovered in the app.
- **No task pagination.** `GET /api/tasks` returns every task the user owns.
- **No real-time updates.** Other tabs or devices only see changes after a reload.
- **Sessions are cookie-based.** Login state lives in a signed session cookie, so
  there is no server-side session revocation list; changing `SECRET_KEY` logs
  everyone out.
