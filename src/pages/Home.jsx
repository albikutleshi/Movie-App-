import { useState } from "react";
import { api } from "../api/tmdb";
import { useAsync } from "../hooks/useAsync";
import { buildContinueWatching } from "../services/watchHistory";
import { useAppState } from "../state/useAppState";
import Hero from "../components/Hero";
import MovieRow from "../components/MovieRow";
import GenrePreferences from "../components/GenrePreferences";
import ErrorMessage from "../components/ErrorMessage";

const Home = () => {
  const {
    activeProfile,
    profilePreferencesAvailable,
    favoriteGenres,
    genreSetupCompleted,
    saveFavoriteGenres,
  } = useAppState();

  if (profilePreferencesAvailable && !genreSetupCompleted) {
    return (
      <main className="catalog-page min-h-[calc(100vh-4rem)] px-4 pt-24 pb-12 sm:px-8 sm:pt-28">
        <GenrePreferences
          key={activeProfile?.id}
          initialGenres={favoriteGenres}
          onSave={saveFavoriteGenres}
        />
      </main>
    );
  }

  return (
    <HomeCatalog
      key={activeProfile?.id}
      profilePreferencesAvailable={profilePreferencesAvailable}
      favoriteGenres={favoriteGenres}
      saveFavoriteGenres={saveFavoriteGenres}
    />
  );
};

const HomeCatalog = ({ profilePreferencesAvailable, favoriteGenres, saveFavoriteGenres }) => {
  const {
    favorites,
    history,
    catalog,
    activeProfile,
  } = useAppState();
  const [editingGenres, setEditingGenres] = useState(false);
  const trending = useAsync(api.trending, "trending");
  const popular = useAsync(() => api.popular(1), "popular");
  const topRated = useAsync(api.topRated, "top");
  const recent = useAsync(api.nowPlaying, "recent");
  const upcoming = useAsync(api.upcoming, "upcoming");
  const trendingSeries = useAsync(api.trendingSeries, "trending-series");
  const popularSeries = useAsync(() => api.popularSeries(1), "popular-series");
  const topRatedSeries = useAsync(api.topRatedSeries, "top-series");
  const airingSeries = useAsync(api.airingSeries, "airing-series");

  // Recommendations stay on movies. A series id is not a movie id.
  const movieFavorites = favorites.filter((item) => item.media_type !== "tv");
  const seeds = movieFavorites.slice(-3).map((f) => f.id);
  const recommended = useAsync(async () => {
    if (seeds.length === 0) return { items: (await api.popular(2)).slice(0, 18), seeded: false };
    const lists = await Promise.all(seeds.map(api.recommendations));
    const owned = new Set(movieFavorites.map((f) => f.id));
    const seen = new Set();
    const items = lists
      .flat()
      .filter((m) => !owned.has(m.id) && !seen.has(m.id) && seen.add(m.id));
    return { items, seeded: true, from: movieFavorites[movieFavorites.length - 1].title };
  }, seeds.join(","));
  const genreMatches = useAsync(
    () => api.byGenres(favoriteGenres),
    favoriteGenres.join(","),
  );

  // An admin can feature a specific title on the banner (Admin > Movies).
  const featuredId = catalog.featured[0];
  const featured = useAsync(() => (featuredId ? api.details(featuredId) : Promise.resolve(null)), String(featuredId));
  const heroMovie = featuredId ? featured.data : trending.data?.[0];
  const cw = buildContinueWatching(history);
  const recommendationMovies = recommended.data?.seeded ? recommended.data.items : [];
  const owned = new Set(favorites.map((movie) => movie.id));
  const seen = new Set(owned);
  const forYouMovies = [...recommendationMovies, ...(genreMatches.data ?? [])].filter(
    (movie) => !seen.has(movie.id) && seen.add(movie.id),
  );
  const forYouLoading =
    (seeds.length > 0 && recommended.loading) ||
    (favoriteGenres.length > 0 && genreMatches.loading);
  const forYouError =
    (seeds.length > 0 && recommended.error) ||
    (favoriteGenres.length > 0 && genreMatches.error);

  return (
    <main className="catalog-page min-h-screen pb-12">
      <Hero movie={heroMovie} />
      <div className="catalog-rows relative z-10">
        <MovieRow
          title="Continue Watching"
          subtitle="Pick up where you left off with an official trailer."
          movies={cw.items}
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
        <MovieRow
          title="For You"
          subtitle="Picked from your favorite genres and My List."
          movies={forYouMovies}
          loading={forYouLoading}
          statusMessage={
            !profilePreferencesAvailable
              ? "Favorite-genre preferences are unavailable until the profile-preferences migration is applied."
              : forYouMovies.length > 0 && forYouError
                ? "Some personalized picks couldn't be loaded."
                : ""
          }
          emptyContent={
            !profilePreferencesAvailable ? (
              <div role="status" className="rounded-xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <h3 className="font-semibold">Genre preferences are unavailable.</h3>
                <p className="text-sm text-gray-400 mt-1">
                  Apply the profile-preferences migration to enable genre setup and personalized recommendations.
                  You can still add movies to My List.
                </p>
              </div>
            ) : forYouError ? (
              <ErrorMessage message="We couldn't load your personalized picks. Please try again later." />
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
                <h3 className="font-semibold">Your next favorite is waiting.</h3>
                <p className="text-sm text-gray-400 mt-1">
                  Choose a few genres or add a movie to My List to build recommendations just for you.
                </p>
                {profilePreferencesAvailable && (
                  <button
                    type="button"
                    className="btn btn-sm nf-btn-ghost mt-4"
                    onClick={() => setEditingGenres(true)}
                  >
                    Choose genres
                  </button>
                )}
              </div>
            )
          }
        >
          {profilePreferencesAvailable && (
            <button
              type="button"
              className="btn btn-xs sm:btn-sm nf-btn-ghost mt-3"
              aria-expanded={editingGenres}
              aria-controls="for-you-genre-preferences"
              onClick={() => setEditingGenres((open) => !open)}
            >
              {editingGenres ? "Close preferences" : "Edit taste"}
            </button>
          )}
          {profilePreferencesAvailable && editingGenres && (
            <div id="for-you-genre-preferences" className="mt-4">
              <GenrePreferences
                key={`${activeProfile?.id}-edit`}
                mode="edit"
                initialGenres={favoriteGenres}
                onSave={async (genres) => {
                  await saveFavoriteGenres(genres);
                  setEditingGenres(false);
                }}
                onCancel={() => setEditingGenres(false)}
              />
            </div>
          )}
        </MovieRow>
        <MovieRow title="Coming Soon" movies={upcoming.data} loading={upcoming.loading} />
        <CatalogBand />
        <MovieRow title="Trending Series" subtitle="What people are watching this week" movies={trendingSeries.data} loading={trendingSeries.loading} />
        <MovieRow title="Popular Series" movies={popularSeries.data} loading={popularSeries.loading} />
        <MovieRow title="Top Rated Series" movies={topRatedSeries.data} loading={topRatedSeries.loading} />
        <MovieRow title="Airing Now" subtitle="Shows currently on the air" movies={airingSeries.data} loading={airingSeries.loading} />
      </div>
    </main>
  );
};

const CatalogBand = () => (
  <section className="catalog-split" aria-label="TV shows">
    <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16">
      <p className="catalog-band-kicker">TV Shows</p>
      <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-1">Series</h2>
      <p className="text-sm text-gray-300 mt-2 max-w-xl">A separate shelf from the films above: trending, popular, top rated, and airing now.</p>
    </div>
  </section>
);

export default Home;
