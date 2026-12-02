// Single place for all movie-data access. When a real backend is added,
// swap the internals of this file (or point BASE at your own API).
const BASE = "https://api.themoviedb.org/3";
const KEY = import.meta.env.VITE_TMDB_API_KEY;

async function get(path, params = {}) {
  const qs = new URLSearchParams({ api_key: KEY, ...params });
  const res = await fetch(`${BASE}/${path}?${qs}`);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

export const GENRES = [
  { key: "action", id: 28, name: "Action" },
  { key: "comedy", id: 35, name: "Comedy" },
  { key: "horror", id: 27, name: "Horror" },
  { key: "romance", id: 10749, name: "Romance" },
  { key: "thriller", id: 53, name: "Thriller" },
  { key: "adventure", id: 12, name: "Adventure" },
  { key: "animation", id: 16, name: "Animation" },
  { key: "scifi", id: 878, name: "Sci-Fi" },
  { key: "drama", id: 18, name: "Drama" },
];

export const img = (path, size = "w500") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

export const officialTrailers = (movie) =>
  (movie?.videos?.results ?? [])
    .filter(
      (video) =>
        video.site === "YouTube" &&
        video.type === "Trailer" &&
        video.official === true &&
        /^[A-Za-z0-9_-]{11}$/.test(video.key ?? ""),
    )
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));

// Titles an admin has hidden (loaded once after sign-in).
let hiddenIds = new Set();
export const setHiddenIds = (ids) => {
  hiddenIds = new Set(ids);
};

const withPoster = (list = []) => list.filter((m) => m.poster_path && !hiddenIds.has(m.id));
const results = (d) => withPoster(d.results);

export const SORTS = {
  popular: "popularity.desc",
  rating: "vote_average.desc",
  newest: "primary_release_date.desc",
};

export const api = {
  trending: () => get("trending/movie/week").then(results),
  popular: (page = 1) => get("movie/popular", { page }).then(results),
  topRated: () => get("movie/top_rated").then(results),
  nowPlaying: () => get("movie/now_playing").then(results),
  async upcoming() {
    const today = new Date().toISOString().slice(0, 10);
    const pages = await Promise.all([1, 2, 3, 4].map((page) => get("movie/upcoming", { page })));
    const seen = new Set();
    return pages
      .flatMap((p) => withPoster(p.results))
      .filter((m) => m.release_date >= today && !seen.has(m.id) && seen.add(m.id))
      .sort((a, b) => a.release_date.localeCompare(b.release_date));
  },
  recommendations: (id) => get(`movie/${id}/recommendations`).then(results),
  byGenre: (genreId, page = 1, sort = "popular") =>
    get("discover/movie", {
      with_genres: genreId,
      page,
      sort_by: SORTS[sort] ?? SORTS.popular,
      "vote_count.gte": sort === "rating" ? 300 : 0,
    }).then((d) => ({ results: withPoster(d.results), totalPages: Math.min(d.total_pages, 500) })),
  byGenres(genreIds) {
    const supportedIds = new Set(GENRES.map((genre) => genre.id));
    const ids = [...new Set(genreIds)].filter((id) => supportedIds.has(id));
    if (ids.length === 0) return Promise.resolve([]);
    return get("discover/movie", {
      with_genres: ids.join("|"),
      sort_by: SORTS.popular,
    }).then(results);
  },
  details: (id) => get(`movie/${id}`, { append_to_response: "credits,similar,videos" }),

  // Suggestions for the navbar search box: movies and people.
  async suggest(q) {
    const d = await get("search/multi", { query: q });
    return d.results
      .filter((r) => (r.media_type === "movie" && r.poster_path) || (r.media_type === "person" && r.profile_path))
      .slice(0, 6);
  },

  // Smart search: titles, actors and genre names.
  async smartSearch(q, page = 1) {
    const needle = q.trim().toLowerCase();
    const genre = GENRES.find((g) => g.name.toLowerCase() === needle || g.key === needle);
    const [titles, people, genreRes] = await Promise.all([
      get("search/movie", { query: q, page }),
      get("search/person", { query: q }),
      genre ? api.byGenre(genre.id) : Promise.resolve(null),
    ]);
    const actors = people.results
      .filter((p) => p.known_for_department === "Acting")
      .slice(0, 3)
      .map((p) => ({
        id: p.id,
        name: p.name,
        profile_path: p.profile_path,
        movies: p.known_for.filter((m) => m.media_type === "movie" && m.poster_path),
      }))
      .filter((a) => a.movies.length > 0);
    return {
      titles: { results: results(titles), totalPages: Math.min(titles.total_pages, 500) },
      actors,
      genre: genre ? { ...genre, results: genreRes.results } : null,
    };
  },
};
