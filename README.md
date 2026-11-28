# MOVIEFLIX

A Netflix-inspired streaming platform **frontend** built with React, Vite, Tailwind CSS and daisyUI. Movie data comes from [TMDB](https://www.themoviedb.org/).

> Streaming is not implemented yet. The Play button shows a "Coming Soon" message. Sign-in is **demo authentication** stored in the browser (not secure).

## Features
- Cinematic landing page, demo sign in / free sign up
- Profiles with avatars and editable names (local demo data)
- Home carousels: Continue Watching (demo data, labelled), Trending, Popular, Top Rated, Recently Added, Recommended, Coming Soon
- Movie details: cast, rating, runtime, genres, similar movies
- My List (localStorage), 9 categories with sorting and pagination
- Smart search by title, actor and genre with suggestions
- Coming Soon page with release countdowns and reminders

## Setup
```bash
npm install
echo "VITE_TMDB_API_KEY=your_tmdb_key" > .env   # free key from themoviedb.org
npm run dev
```

## Structure
- `src/api/tmdb.js` – all data access (swap for your backend later)
- `src/auth/demoAuth.js` – demo auth (replace with a real provider)
- `src/services/watchHistory.js` – viewing history (to be written by the future player)
- `src/state/` – My List, profiles, reminders, toasts
- `src/pages/`, `src/components/`, `src/lib/router.js` (hash router)
