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

// Best playable YouTube videos first: official trailers, then any trailer, then teasers.
export const officialTrailers = (movie) => {
  const rank = (v) => (v.type === "Trailer" ? (v.official === true ? 0 : 1) : 2);
  return (movie?.videos?.results ?? [])
    .filter(
      (video) =>
        video.site === "YouTube" &&
        (video.type === "Trailer" || video.type === "Teaser") &&
        /^[A-Za-z0-9_-]{11}$/.test(video.key ?? ""),
    )
    .sort((a, b) => rank(a) - rank(b) || (b.published_at ?? "").localeCompare(a.published_at ?? ""));
};

// Titles an admin has hidden (loaded once after sign-in).
let hiddenIds = new Set();
export const setHiddenIds = (ids) => {
  hiddenIds = new Set(ids);
};

export const mediaTypeOf = (item) => (item?.media_type === "tv" ? "tv" : "movie");

const MEDIA_KEY = "movieflix_media_types";

export const rememberMediaType = (id, type) => {
  try {
    const map = JSON.parse(localStorage.getItem(MEDIA_KEY) || "{}");
    map[String(id)] = mediaTypeOf({ media_type: type });
    localStorage.setItem(MEDIA_KEY, JSON.stringify(map));
  } catch {
    /* The title still works in this session if storage is blocked. */
  }
};

export const applyRememberedTypes = (items = []) => {
  let map = {};
  try {
    map = JSON.parse(localStorage.getItem(MEDIA_KEY) || "{}");
  } catch {
    map = {};
  }
  return items.map((item) => asTitle(item, item.media_type === "tv" || map[String(item.id)] === "tv" ? "tv" : item.media_type));
};

// Movies use title/release_date. Series use name/first_air_date. One shape for the UI.
export const asTitle = (item, mediaType = item?.media_type || "movie") => {
  if (!item) return item;
  const type = mediaType === "tv" ? "tv" : "movie";
  return {
    ...item,
    media_type: type,
    title: item.title || item.name || "Untitled",
    release_date: item.release_date || item.first_air_date || "",
    runtime: type === "tv" ? item.episode_run_time?.[0] || item.last_episode_to_air?.runtime || item.runtime || 0 : item.runtime,
  };
};

const withPoster = (list = [], mediaType) =>
  list.filter((m) => m.poster_path && !hiddenIds.has(m.id)).map((m) => asTitle(m, mediaType || m.media_type));
const results = (d, mediaType) => withPoster(d.results, mediaType);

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
  recommendations: (id) => get(`movie/${id}/recommendations`).then((d) => results(d, "movie")),
  trendingSeries: () => get("trending/tv/week").then((d) => results(d, "tv")),
  popularSeries: (page = 1) => get("tv/popular", { page }).then((d) => results(d, "tv")),
  topRatedSeries: () => get("tv/top_rated").then((d) => results(d, "tv")),
  airingSeries: () => get("tv/on_the_air").then((d) => results(d, "tv")),
  season: (id, seasonNumber) => get(`tv/${id}/season/${seasonNumber}`),
  seasonVideos: (id, seasonNumber) => get(`tv/${id}/season/${seasonNumber}/videos`),
  async watchProviders(id, mediaType = "movie") {
    const type = mediaType === "tv" ? "tv" : "movie";
    const d = await get(`${type}/${id}/watch/providers`);
    const all = d.results ?? {};
    for (const region of ["AL", "XK", "US"]) {
      const r = all[region];
      if (r && (r.flatrate?.length || r.rent?.length || r.buy?.length)) return { region, ...r };
    }
    return null;
  },
  async person(id) {
    const d = await get(`person/${id}`, { append_to_response: "combined_credits" });
    const seen = new Set();
    const credits = (d.combined_credits?.cast ?? [])
      .filter((c) => (c.media_type === "movie" || c.media_type === "tv") && c.poster_path && !hiddenIds.has(c.id))
      .filter((c) => !seen.has(`${c.media_type}-${c.id}`) && seen.add(`${c.media_type}-${c.id}`))
      .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
      .map((c) => asTitle(c, c.media_type));
    return { ...d, credits };
  },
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
  async details(id, mediaType = "movie") {
    const type = mediaType === "tv" ? "tv" : "movie";
    const data = asTitle(await get(`${type}/${id}`, { append_to_response: "credits,similar,videos" }), type);
    // TMDB returns English videos by default. Also ask for the title's own language so
    // non-English shows (Turkish, Korean, ...) still get a trailer.
    const hasTrailer = (data.videos?.results ?? []).some((v) => v.site === "YouTube" && v.type === "Trailer");
    if (!hasTrailer) {
      try {
        const lang = data.original_language || "en";
        const extra = await get(`${type}/${id}/videos`, { include_video_language: `${lang},en,null` });
        const seen = new Set((data.videos?.results ?? []).map((v) => v.key));
        data.videos = { results: [...(data.videos?.results ?? []), ...(extra.results ?? []).filter((v) => !seen.has(v.key))] };
      } catch {
        /* No extra videos: the page falls back to "Video unavailable". */
      }
    }
    if (data.similar?.results) {
      data.similar = { ...data.similar, results: data.similar.results.map((item) => asTitle(item, type)) };
    }
    return data;
  },

  // Suggestions for the navbar search box: movies and people.
  async suggest(q) {
    const d = await get("search/multi", { query: q });
    return d.results
      .filter((r) => ((r.media_type === "movie" || r.media_type === "tv") && r.poster_path) || (r.media_type === "person" && r.profile_path))
      .slice(0, 6)
      .map((r) => (r.media_type === "person" ? r : asTitle(r, r.media_type)));
  },

  // Smart search: titles, actors and genre names.
  async smartSearch(q, page = 1) {
    const needle = q.trim().toLowerCase();
    const genre = GENRES.find((g) => g.name.toLowerCase() === needle || g.key === needle);
    const [titles, series, people, genreRes] = await Promise.all([
      get("search/movie", { query: q, page }),
      get("search/tv", { query: q, page }),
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
        movies: (p.known_for ?? [])
          .filter((m) => (m.media_type === "movie" || m.media_type === "tv") && m.poster_path)
          .map((m) => asTitle(m, m.media_type)),
      }))
      .filter((a) => a.movies.length > 0);
    return {
      titles: { results: results(titles, "movie"), totalPages: Math.min(titles.total_pages, 500) },
      series: { results: results(series, "tv"), totalPages: Math.min(series.total_pages, 500) },
      actors,
      genre: genre ? { ...genre, results: genreRes.results } : null,
    };
  },
};
