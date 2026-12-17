import { useCallback, useEffect, useRef, useState } from "react";
import { img, api, GENRES, officialTrailers } from "../api/tmdb";
import { navigate } from "../lib/router";
import { formatDate, runtime, year } from "../lib/format";
import { useAsync } from "../hooks/useAsync";
import { useAppState } from "../state/useAppState";
import ErrorMessage from "../components/ErrorMessage";
import MovieRow from "../components/MovieRow";
import VideoPlayer from "../components/VideoPlayer";
import SeasonsEpisodes from "../components/SeasonsEpisodes";
import WhereToWatch from "../components/WhereToWatch";

const MovieDetails = ({ movieId, mediaType = "movie" }) => {
  const { isFavorite, toggleFavorite, history, recordProgress } = useAppState();
  const isSeries = mediaType === "tv";
  const { data: movie, loading, error } = useAsync(() => api.details(movieId, mediaType), `${mediaType}-${movieId}`);
  const [playing, setPlaying] = useState(false);
  const [startPosition, setStartPosition] = useState(0);
  const [unavailableKey, setUnavailableKey] = useState(null);
  const playerSection = useRef(null);

  const trailer = officialTrailers(movie)[0];
  const saved = history.find((item) => item.id === Number(movieId));
  const canPlay = Boolean(trailer && unavailableKey !== trailer.key);
  const initialPosition = saved?.video_provider === "youtube" && saved.video_key === trailer?.key
    ? saved.playback_position_seconds
    : 0;
  const savePlayback = useCallback(
    (playback) => movie && recordProgress(movie, playback),
    [movie, recordProgress],
  );

  useEffect(() => {
    if (playing) playerSection.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [playing]);

  if (loading) return <div className="pt-28 px-5 sm:px-10"><div className="h-[60vh] rounded-2xl nf-shimmer" /></div>;
  if (error || !movie) return <div className="pt-28 px-5 sm:px-10"><ErrorMessage message={isSeries ? "Failed to load this series." : "Failed to load this movie."} /></div>;

  const cast = movie.credits?.cast?.slice(0, 12) ?? [];
  const director = movie.credits?.crew?.find((person) => person.job === "Director");
  const creators = movie.created_by ?? [];
  const similar = (movie.similar?.results ?? []).filter((item) => item.poster_path);
  const backdrop = img(movie.backdrop_path, "original");
  const resume = initialPosition > 0;
  const startTrailer = () => {
    setStartPosition(initialPosition);
    setPlaying(true);
  };

  return (
    <main className="catalog-page min-h-screen pb-16 text-left">
      <section
        className="relative min-h-[68vh] sm:min-h-[76vh] bg-cover bg-center"
        style={backdrop ? { backgroundImage: `url(${backdrop})` } : undefined}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#090b0d]/95 via-[#090b0d]/75 to-[#090b0d]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d0f] via-transparent to-black/20" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 pt-28 sm:pt-36 pb-12 sm:pb-16 grid md:grid-cols-[minmax(190px,280px)_1fr] gap-8 lg:gap-12 items-center">
          <div className="w-40 sm:w-56 md:w-full mx-auto md:mx-0">
            {img(movie.poster_path) ? (
              <img src={img(movie.poster_path)} alt={`${movie.title} poster`} className="w-full aspect-[2/3] object-cover rounded-xl shadow-2xl ring-1 ring-white/15" />
            ) : (
              <div className="aspect-[2/3] rounded-xl bg-slate-800 grid place-items-center text-center p-4">{movie.title}</div>
            )}
          </div>
          <div className="max-w-3xl">
            <p className="catalog-eyebrow mb-3">{isSeries ? "SERIES DETAILS" : "MOVIE DETAILS"}</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">{movie.title}</h1>
            {movie.tagline && <p className="italic text-gray-300 mt-3">{movie.tagline}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm mt-5 mb-4 text-gray-200">
              <span className="text-amber-300 font-bold">★ {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"}</span>
              <span>{year(movie.release_date) || "Release date unknown"}</span>
              {movie.runtime > 0 && <span>{isSeries ? `${movie.runtime}m / episode` : runtime(movie.runtime)}</span>}
              {isSeries && movie.number_of_seasons > 0 && <span>{movie.number_of_seasons} seasons</span>}
              <span className="border border-white/30 px-2 py-0.5 rounded text-xs">{movie.status || (isSeries ? "Series" : "Movie")}</span>
            </div>
            <div className="flex flex-wrap gap-2 mb-5">
              {(movie.genres ?? []).map((genre) => {
                const known = GENRES.find((item) => item.id === genre.id);
                return (
                  <button
                    key={genre.id}
                    onClick={() => known && navigate(`/category/${known.key}`)}
                    className="px-3 py-1 rounded-full text-sm bg-white/10 hover:bg-white/20 transition-colors"
                  >
                    {genre.name}
                  </button>
                );
              })}
            </div>
            <p className="text-base sm:text-lg text-gray-100 leading-relaxed mb-6">
              {movie.overview || "No description available."}
            </p>
            <div className="flex flex-wrap gap-3">
              {canPlay ? (
                <button className="btn catalog-cta px-6" onClick={startTrailer} disabled={playing}>
                  {playing ? "Trailer playing" : resume ? "▶ Resume trailer" : "▶ Play trailer"}
                </button>
              ) : (
                <button className="btn catalog-unavailable px-6" disabled>Video unavailable</button>
              )}
              <button className="btn nf-btn-ghost border border-white/20" onClick={() => toggleFavorite(movie)}>
                {isFavorite(movie.id) ? "✓ In My List" : "+ Add to My List"}
              </button>
            </div>
            {!trailer && <p className="mt-3 text-sm text-gray-400">Video unavailable — no trailer is listed for this {isSeries ? "series" : "movie"}.</p>}
            {trailer && unavailableKey === trailer.key && (
              <p role="status" className="mt-3 text-sm text-gray-300">Video unavailable — this trailer cannot be played here.</p>
            )}
          </div>
        </div>
      </section>

      {playing && trailer && canPlay && (
        <section ref={playerSection} className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-8">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <p className="catalog-eyebrow">{trailer.official === true ? "OFFICIAL YOUTUBE TRAILER" : trailer.type === "Teaser" ? "YOUTUBE TEASER" : "YOUTUBE TRAILER"}</p>
              <h2 className="text-xl font-semibold mt-1">{movie.title}</h2>
            </div>
            <button className="btn nf-btn-ghost" onClick={() => setPlaying(false)}>Close trailer</button>
          </div>
          <VideoPlayer
            videoKey={trailer.key}
            initialPosition={startPosition}
            onProgress={savePlayback}
            onUnavailable={() => setUnavailableKey(trailer.key)}
          />
        </section>
      )}

      <section className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-8">
        <h2 className="text-2xl font-bold mb-4">{isSeries ? "About the series" : "About the film"}</h2>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 text-sm">
          <div><dt className="text-gray-500">{isSeries ? "First aired" : "Release date"}</dt><dd className="mt-1">{formatDate(movie.release_date)}</dd></div>
          {isSeries && movie.number_of_episodes > 0 && <div><dt className="text-gray-500">Episodes</dt><dd className="mt-1">{movie.number_of_episodes}</dd></div>}
          {!isSeries && director && <div><dt className="text-gray-500">Director</dt><dd className="mt-1">{director.name}</dd></div>}
          {isSeries && creators.length > 0 && <div><dt className="text-gray-500">Created by</dt><dd className="mt-1">{creators.map((person) => person.name).join(", ")}</dd></div>}
          <div><dt className="text-gray-500">Status</dt><dd className="mt-1">{movie.status || "—"}</dd></div>
          {movie.production_countries?.length > 0 && (
            <div><dt className="text-gray-500">Country</dt><dd className="mt-1">{movie.production_countries.map((country) => country.name).join(", ")}</dd></div>
          )}
        </dl>
      </section>

      {isSeries && <SeasonsEpisodes key={movie.id} seriesId={movie.id} seasons={movie.seasons} fallbackTrailer={trailer} />}

      <WhereToWatch key={`${mediaType}-${movie.id}`} id={movie.id} mediaType={mediaType} />

      {cast.length > 0 && (
        <section className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-8">
          <h2 className="text-2xl font-bold mb-4">Cast</h2>
          <div className="flex gap-4 overflow-x-auto nf-row pb-3">
            {cast.map((person) => (
              <button
                key={person.id}
                onClick={() => navigate(`/person/${person.id}`)}
                className="shrink-0 w-24 sm:w-28 text-center group"
              >
                {person.profile_path ? (
                  <img src={img(person.profile_path, "w185")} alt={person.name} loading="lazy" className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover mb-2 group-hover:ring-2 ring-[#e3ad69] transition" />
                ) : (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#20252a] mb-2 grid place-items-center text-3xl" aria-hidden="true">◉</div>
                )}
                <span className="block text-sm font-medium leading-tight">{person.name}</span>
                <span className="block text-xs text-gray-400 leading-tight mt-1">{person.character}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="pt-8">
        <MovieRow title={isSeries ? "More series like this" : "More like this"} movies={similar} />
      </div>
    </main>
  );
};

export default MovieDetails;
