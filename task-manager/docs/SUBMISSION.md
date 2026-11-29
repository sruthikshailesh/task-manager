# Submission — Task Management Application

Flask + MySQL + vanilla HTML/CSS/JS task manager built across six phases.
Replace the two placeholders below with your real links before submitting.

## Live URL

<!-- Replace with the deployed URL (see README → Deploying to Render). -->
https://your-app.onrender.com

## GitHub repository

<!-- Replace with the public repository URL. -->
https://github.com/your-user/task-manager

## Requirements mapping

| Requirement | Status | Where it lives |
| --- | --- | --- |
| User authentication and authorization | Implemented | `app.py` (`/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`), `auth.py` (`login_required`), session cookie with `HttpOnly`, `SameSite=Lax`, and `Secure` in production. Password hashes only (werkzeug PBKDF2). |
| CRUD for tasks | Implemented | `tasks.py` blueprint at `/api/tasks` with GET/POST/GET-by-id/PUT/DELETE. Every query is scoped to `session["user_id"]`, so another user's task returns `404`. Dashboard UI in `templates/dashboard.html`, `static/js/tasks.js`, `static/css/style.css`. |
| Responsive design | Implemented | `static/css/style.css`: single-column task list below 720px, two columns above, wrapping form rows and filter bar, and a `@media (max-width: 480px)` block that tightens the page and card padding. |
| Real-time updates (optional) | **Not implemented** | Deliberately out of scope. Live updates need a persistent connection (WebSockets/SSE) plus a push channel from the database, which means a realtime service or a polling layer the brief did not ask for. Instead the dashboard keeps a local copy of each task and re-renders it after each successful write, so the current tab is always accurate; other tabs see changes after a reload. The limitations are documented in `README.md`. |

## Screenshots to take

Capture these at a desktop width (about 1280px) unless noted.

1. **Login page** — `/login`, empty form. Shows the auth card, fields and the link to register.
2. **Register page** — `/register`, ideally with the "At least 6 characters" hint visible and one validation error shown (submit a short password) so error styling is visible.
3. **Dashboard with three statuses** — signed in, three tasks with `pending`, `in_progress` and `done`. Shows the add-task form, the filter bar and the colour-coded status badges plus left borders.
4. **Edit form** — one card with the Edit form open (title, description, status select, Save/Cancel), with the other cards closed for contrast.
5. **Mobile width** — the same dashboard at 390px wide (device toolbar or a resized window), showing the single-column layout, wrapped filters and full-width form.

## Demo script

A five-minute walkthrough for a video or live review.

1. **Start signed out.** Open `/` and show that it redirects to `/login` — the dashboard is not reachable without a session.
2. **Register.** Create an account at `/register`. Mention that the password is stored only as a PBKDF2 hash, never in plain text.
3. **Log in.** Sign in and land on the dashboard. Point out the account name in the header and the Log out button.
4. **Create tasks.** Add three tasks using the form, one per status (Pending, In Progress, Done). Note that the new card appears at the top without a page reload, and that the default status is Pending.
5. **Filter.** Click All / Pending / In Progress / Done and show that filtering is instant and does not hit the server.
6. **Edit inline.** Open Edit on one card, change its title and status, and Save. Show that only the changed fields are sent (Network tab) and the badge updates in place.
7. **Change status from the card.** Use the card's status dropdown and show the badge and filter result updating.
8. **Delete.** Delete a task and confirm the browser dialog; show the card disappearing.
9. **Responsive check.** Shrink the window to a phone width and show the single-column layout.
10. **Security spot-check.** In the Network tab, show the `X-Frame-Options`, `Content-Security-Policy` and `X-Content-Type-Options` response headers, then log out and confirm `/api/tasks` returns `401` JSON rather than an HTML page.
