# Task Manager

A small task management web app: sign in, keep a list of tasks, and filter, sort and update them with changes appearing live in other open windows.

## Features

- Sign up and log in with email and password.
- Create, edit and delete tasks.
- Change a task's status: to do, in progress, done.
- Search task titles and descriptions.
- Filter by status and by priority.
- Sort by due date or by priority.
- Due-date badges ("Due today", "3 days overdue", and so on).
- Live updates across windows and tabs through Supabase Realtime.
- Responsive layout from small phones up to desktop.

## Tech stack

- React with Vite and TypeScript
- Tailwind CSS
- Supabase for authentication, Postgres storage, Row Level Security and Realtime
- Vitest for unit tests
- Deployed on Vercel

## Setup

1. Clone the repository and move into the app folder:

   ```bash
   git clone <your-repository-url>
   cd web
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create your local environment file and fill it in:

   ```bash
   cp .env.example .env
   ```

   Put the Project URL and the anon public key from Supabase into `.env` (Project Settings, then API). `VITE_SUPABASE_URL` is the project URL and `VITE_SUPABASE_ANON_KEY` is the anon public key. Never put the service_role key in this file.

4. Create the database. Open the Supabase SQL Editor and run the files in `supabase/migrations/` in order:

   - `001_tasks.sql` creates the `tasks` table, the `updated_at` trigger and the Row Level Security policies.
   - `002_realtime.sql` adds the table to the Realtime publication.

   Running them twice is not safe; on a fresh project just run each one once.

5. In Supabase, open Authentication and its Email provider settings. For local development it is easiest to turn off "Confirm email"; if you leave it on, sign up and then confirm the address from the email before logging in.

6. Start the dev server:

   ```bash
   npm run dev
   ```

   Vite prints the local address, usually http://127.0.0.1:5173.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server with hot reload. |
| `npm run build` | Type-checks with `tsc -b` and writes the production bundle to `dist/`. |
| `npm run preview` | Serves the built `dist/` folder locally. |
| `npm test` | Runs the Vitest unit tests once. |
| `npm run lint` | Runs oxlint over the source. |
| `npm run test:rls` | Checks the Row Level Security policies against your Supabase project. Needs "Confirm email" turned off, because it creates two temporary users (and leaves them in Authentication). It also uses up Supabase's built-in email quota if that is what your project uses. |

## Security notes

- Row Level Security is the security boundary. Every query is limited to rows where `user_id` matches the signed-in user, so one account cannot read or change another account's tasks.
- The anon key is public by design. It is shipped in the browser bundle, and it is safe there only because Row Level Security is enabled.
- The service_role key bypasses Row Level Security. It must never be added to this frontend, to `.env`, or to the Vercel environment variables for the site.
- `.env` is git-ignored. Only `.env.example` with placeholder values belongs in the repository.

## Deployment

The app is a single-page application, so Vercel must rewrite every path to `index.html`. `vercel.json` already does that.

1. Push the repository to GitHub.
2. Import the repository in Vercel. If the repository root is above the app, set the Root Directory to `web`. Choose the Vite framework preset.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel under Environment Variables, for both Production and Preview. Use the anon public key.
4. Deploy and copy the production URL.
5. In Supabase, open Authentication and then URL Configuration. Set the Site URL to the Vercel URL, and add the Vercel URL and http://127.0.0.1:5173 to the Redirect URLs.
6. Open the live URL, sign up, and try the app. Refresh a page such as `/dashboard` to confirm the rewrite returns the app instead of a 404.

## Known limitations

- There is no password reset flow.
- Tasks cannot be shared between users.
- There are no file attachments.
- Live updates depend on the Supabase project having Realtime enabled for the `tasks` table. If Realtime is off, the status badge shows the connection state and the list still works, but other windows will not update until a reload.
