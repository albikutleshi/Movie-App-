import { api } from "../api/tmdb";
import { useAsync } from "../hooks/useAsync";
import { buildContinueWatching } from "../services/watchHistory";
import { useAppState } from "../state/useAppState";
import Hero from "../components/Hero";
import MovieRow from "../components/MovieRow";

const Home = () => {
  const { favorites, history, catalog } = useAppState();
  const trending = useAsync(api.trending, "trending");
  const popular = useAsync(() => api.popular(1), "popular");
  const topRated = useAsync(api.topRated, "top");
  const recent = useAsync(api.nowPlaying, "recent");
  const upcoming = useAsync(api.upcoming, "upcoming");

  // Recommendations are seeded from the latest titles in My List.
  const seeds = favorites.slice(-3).map((f) => f.id);
  const recommended = useAsync(async () => {
    if (seeds.length === 0) return { items: (await api.popular(2)).slice(0, 18), seeded: false };
    const lists = await Promise.all(seeds.map(api.recommendations));
    const owned = new Set(favorites.map((f) => f.id));
    const seen = new Set();
    const items = lists
      .flat()
      .filter((m) => !owned.has(m.id) && !seen.has(m.id) && seen.add(m.id));
    return { items, seeded: true, from: favorites[favorites.length - 1].title };
  }, seeds.join(","));

  // An admin can feature a specific title on the banner (Admin > Movies).
  const featuredId = catalog.featured[0];
  const featured = useAsync(() => (featuredId ? api.details(featuredId) : Promise.resolve(null)), String(featuredId));
  const heroMovie = featuredId ? featured.data : trending.data?.[0];
  const cw = buildContinueWatching(trending.data ?? [], history);

  return (
    <>
      <Hero movie={heroMovie} />
      <div className="-mt-16 relative z-10">
        <MovieRow
          title="Continue Watching"
          subtitle={cw.isDemo ? "Demo data. Your real viewing history will appear here once streaming is available." : undefined}
          movies={cw.items}
          loading={trending.loading}
          badge={cw.isDemo ? "DEMO" : undefined}
          progressOf={(m) => m.progress}
        />
        <MovieRow title="Trending Now" movies={trending.data} loading={trending.loading} />
        <MovieRow title="Popular Movies" movies={popular.data} loading={popular.loading} />
        <MovieRow title="Top Rated" movies={topRated.data} loading={topRated.loading} />
        <MovieRow title="Recently Added" subtitle="Now playing in theaters" movies={recent.data} loading={recent.loading} />
        <MovieRow
          title="Recommended For You"
          subtitle={recommended.data?.seeded ? `Because you added ${recommended.data.from}` : "Add titles to My List to personalize this row"}
          movies={recommended.data?.items}
          loading={recommended.loading}
        />
        <MovieRow title="Coming Soon" movies={upcoming.data} loading={upcoming.loading} />
      </div>
    </>
  );
};

export default Home;
