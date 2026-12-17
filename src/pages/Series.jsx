import { api, img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { year } from "../lib/format";
import { useAsync } from "../hooks/useAsync";
import { useAppState } from "../state/useAppState";
import MovieRow from "../components/MovieRow";
import Top10Row from "../components/Top10Row";

const Series = () => {
  const { isFavorite, toggleFavorite } = useAppState();
  const trending = useAsync(api.trendingSeries, "series-trending");
  const popular = useAsync(() => api.popularSeries(1), "series-popular");
  const topRated = useAsync(api.topRatedSeries, "series-top");
  const airing = useAsync(api.airingSeries, "series-airing");
  const featured = trending.data?.[0];
  const backdrop = img(featured?.backdrop_path, "original");

  return (
    <main className="catalog-page min-h-screen pb-12">
      <header
        className="catalog-hero relative w-full min-h-[68vh] sm:min-h-[78vh] flex items-end bg-cover bg-center"
        style={backdrop ? { backgroundImage: `url(${backdrop})` } : undefined}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#080a0c]/95 via-[#080a0c]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d0f] via-transparent to-black/25" />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 pt-28 pb-16 text-left">
          <p className="catalog-eyebrow mb-4">TV SHOWS</p>
          {featured ? (
            <>
              <h1 className="max-w-3xl text-4xl sm:text-6xl font-extrabold leading-[1.02] tracking-tight mb-4">{featured.title}</h1>
              <p className="text-sm text-gray-200 mb-4">
                {year(featured.release_date)}
                {featured.vote_average > 0 ? ` · ★ ${featured.vote_average.toFixed(1)}` : ""}
              </p>
              <p className="max-w-2xl text-sm sm:text-lg text-gray-200 leading-relaxed mb-7 line-clamp-3">{featured.overview}</p>
              <div className="flex flex-wrap gap-3">
                <button className="btn catalog-cta px-6" onClick={() => navigate(`/tv/${featured.id}`)}>
                  View series <span aria-hidden="true">→</span>
                </button>
                <button className="btn nf-btn-ghost border border-white/20" onClick={() => toggleFavorite(featured)}>
                  {isFavorite(featured.id) ? "✓ In your list" : "+ Add to My List"}
                </button>
              </div>
            </>
          ) : (
            <div className="h-40 max-w-xl rounded-xl nf-shimmer" />
          )}
        </div>
      </header>
      <div className="catalog-rows relative z-10">
        <Top10Row title="Top 10 Series This Week" subtitle="Ranked by what people watch right now" movies={trending.data} loading={trending.loading} />
        <MovieRow title="Trending Series" subtitle="What people are watching this week" movies={trending.data} loading={trending.loading} />
        <MovieRow title="Popular Series" movies={popular.data} loading={popular.loading} />
        <MovieRow title="Top Rated Series" movies={topRated.data} loading={topRated.loading} />
        <MovieRow title="Airing Now" subtitle="Shows currently on the air" movies={airing.data} loading={airing.loading} />
      </div>
    </main>
  );
};

export default Series;
