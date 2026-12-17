# MOVIEFLIX

A Netflix-inspired streaming platform **frontend with a real Supabase backend**: React + Vite + Tailwind + daisyUI, movie data from [TMDB](https://www.themoviedb.org/).

> MovieFlix is a movie catalog, not a full-film streaming service. Playback is limited to official YouTube trailers listed by TMDB; titles without an embeddable approved trailer show **Video unavailable**. Continue Watching contains only trailers with real playback progress.

## Features
- Cinematic landing page, Supabase Auth: sign up, sign in, sign out, forgot/reset password, persistent sessions ("Remember me")
- Per-user, cross-device data: **My List, profiles, reminders, trailer resume / Continue Watching, preferences** (PostgreSQL + Row Level Security)
- One-time, skippable profile-specific genre setup (editable later) and a personalized **For You** row combining TMDB genre discovery with movies from My List
- Protected admin dashboard: user stats, recent registrations, user management (roles, suspend), movie management (feature / hide titles)
- TMDB-powered home carousels, movie details, categories, smart search (title / actor / genre), Coming Soon with reminders
- **Series:** a Series page (Top 10, trending, popular, top rated, airing now), series detail pages with a Netflix-style season picker and episode list, and a trailer button per season
- **Where to watch:** legal streaming, rent and buy options per title (TMDB watch-provider data, powered by JustWatch)
- **Actor pages:** photo, biography and full filmography, opened from the cast list
- **Guest mode:** "Continue as Guest" on the sign-in page lets anyone browse, search and keep a temporary My List without an account. Guest data lives only in that browser's localStorage (not synced, erased if browser data is cleared). Guests never contact Supabase, so RLS is never bypassed and no fake accounts are created. Admin-hidden/featured titles don't apply to guests (they need a signed-in session to read them).
- **Demo mode:** if no Supabase credentials are configured, everything still runs using browser storage (clearly labelled, *not secure*, admin disabled)

## What you need
| Item | Where | Cost |
|---|---|---|
| TMDB API key | https://www.themoviedb.org/settings/api | free |
| Supabase project (URL + anon key) | https://supabase.com | free tier |

## Setup

### 1. Create a free Supabase project
1. Sign up at https://supabase.com and click **New project** (pick any name, a strong database password, and the nearest region).
2. Wait for it to finish provisioning.

### 2. Configure environment variables
```bash
cp .env.example .env
```
Fill in `.env`:
```
VITE_TMDB_API_KEY=<your TMDB key>
VITE_SUPABASE_URL=<Supabase > Project Settings > API > Project URL>
VITE_SUPABASE_ANON_KEY=<Supabase > Project Settings > API > anon / publishable key>
```
**Never** put the `service_role` key in this project. Anything starting with `VITE_` is shipped to the browser. The anon key is designed to be public; security comes from Row Level Security. `.env` is git-ignored.

### 3. Run the database migration
For a new project, run the SQL files in `supabase/migrations/` in timestamp order from **Supabase > SQL Editor**. For an existing project, run each additive migration not yet applied, in timestamp order. This includes `20261130000000_watch_video_resume.sql` for trailer resume and `20261201000000_profile_recommendation_preferences.sql` for profile-specific discovery preferences. (With the Supabase CLI: `supabase link` then `supabase db push`.)

The migrations create the tables (`accounts`, `profiles`, `favorites`, `watch_history` + `continue_watching` view, `reminders`, `preferences`, `profile_preferences`, `catalog_overrides`), their relationships, RLS policies, grants, input constraints, the sign-up trigger, and admin functions. `profile_preferences` keeps favorite genres and setup completion per profile. The trailer-resume migration stores a YouTube trailer key and playback position/duration on the existing per-profile history rows; it does not add video files or full-film streams.

### 4. Configure authentication
In **Supabase > Authentication**:
- **Providers > Email**: enabled (default). Keep **Confirm email** on for production. For quick local testing you may turn it off.
- Set **Minimum password length** to 8 or more (Authentication > Sign In / Providers > Email).
- **URL Configuration**: set **Site URL** to where the app runs (`http://localhost:5173` locally, your real domain in production) and add the same URL under **Redirect URLs**. Password-reset emails link back to this URL.
- The built-in email sender is rate-limited; for production configure custom SMTP.

### 5. Create the first administrator (securely)
There is deliberately **no way to become admin from the app**. Admin status lives in the database and can only be granted by someone with database access:
1. Sign up normally in the app with the email you want to be admin (and confirm it).
2. In **Supabase > SQL Editor** run:
```sql
update public.accounts set role = 'admin' where email = 'you@example.com';
```
3. Sign out and in again. An **Admin** link appears in the navbar.

Further admins can be promoted from **Admin > Users**. Admins cannot change or suspend their own account.

### 6. Run locally
```bash
npm install
npm run dev
```

## How security works
- **RLS on every table.** Users can only read/write rows where `account_id = auth.uid()`. The `anon` role has no table access at all.
- **Admin checks happen in Postgres**, not the UI: `is_admin()` is used by RLS policies and by the `admin_stats`, `admin_set_role`, `admin_set_suspended` functions, which raise `not authorized` for everyone else. The Admin link and page guard are only conveniences.
- `role` and `is_suspended` cannot be edited by users (column-level grants). New sign-ups are always `user`.
- Admins can list accounts but **cannot read other users' lists, history or reminders**.
- Suspended accounts lose access to their data at the database level.
- Inputs are validated in the UI and by CHECK constraints (lengths, ranges, formats, max 5 profiles per account, last profile can't be deleted).
- Only the public anon key is used in the browser.

## Testing the database / RLS
The migration and all policies are covered by an automated test that runs against an in-memory Postgres (PGlite) with a stub of Supabase's auth layer:
```bash
npm install --no-save @electric-sql/pglite
node supabase/tests/rls.test.mjs
```
It checks cross-user isolation, anonymous access, privilege escalation attempts, admin-only functions, suspension, profile limits, and input constraints.

## Project structure
- `supabase/migrations/` – database schema, RLS, functions
- `supabase/tests/` – RLS test
- `src/lib/supabase.js` – Supabase client (anon key only)
- `src/auth/authService.js` – auth API (Supabase or demo fallback)
- `src/services/` – `supabaseBackend.js` / `localBackend.js` (same interface), `adminApi.js`, `watchHistory.js`
- `src/state/` – app state with optimistic updates that sync to the backend
- `src/api/tmdb.js` – all TMDB access
- `src/pages/`, `src/components/`, `src/lib/router.js` (hash router: `#/series`, `#/tv/:id`, `#/movie/:id`, `#/person/:id`, `#/search?q=`, ...)
- `src/components/SeasonsEpisodes.jsx`, `WhereToWatch.jsx`, `Top10Row.jsx`, `ErrorBoundary.jsx`

## Preparing for streaming
The app requests TMDB's YouTube video records (also in the title's original language) and plays the best trailer: an official trailer first, then any trailer, then a teaser. The player labels which one it is. The embedded player records its real playback position and duration to the active profile's `watch_history` row; signed-in users sync through Supabase, while demo/guest history stays in browser storage. `continue_watching` excludes entries without an approved YouTube source and real progress. Profile-specific favorite genres power the For You row alongside recommendations from My List. No full-film sources are configured or inferred.
