import { img } from "../api/tmdb";
import { api, GENRES } from "../api/tmdb";
import { navigate } from "../lib/router";
import { formatDate, runtime, year } from "../lib/format";
import { useAsync } from "../hooks/useAsync";
import { useAppState } from "../state/useAppState";
import ErrorMessage from "../components/ErrorMessage";
import MovieRow from "../components/MovieRow";

const MovieDetails = ({ movieId }) => {
  const { isFavorite, toggleFavorite, showToast } = useAppState();
  const { data: movie, loading, error } = useAsync(() => api.details(movieId), movieId);

  if (loading) return <div className="pt-28 px-4 sm:px-12"><div className="h-[60vh] rounded-md nf-shimmer" /></div>;
  if (error || !movie) return <div className="pt-28 px-4 sm:px-12"><ErrorMessage message="Failed to load this movie." /></div>;

  const cast = movie.credits?.cast?.slice(0, 12) ?? [];
  const director = movie.credits?.crew?.find((c) => c.job === "Director");
  const similar = (movie.similar?.results ?? []).filter((m) => m.poster_path);
  const bg = img(movie.backdrop_path, "original");

  return (
    <main className="min-h-screen text-left">
      <section
        className="relative bg-cover bg-center"
        style={bg ? { backgroundImage: `url(${bg})` } : undefined}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/40" />
        <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-[#141414] to-transparent" />
        <div className="relative z-10 px-4 sm:px-12 pt-28 pb-16 flex flex-col md:flex-row gap-8 pw-rise">
          <img
            src={img(movie.poster_path) || "https://via.placeholder.com/500x750?text=No+Image"}
            alt={movie.title}
            className="w-48 sm:w-64 rounded-md shadow-2xl self-center md:self-start"
          />
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-2">{movie.title}</h1>
            {movie.tagline && <p className="italic text-gray-300 mb-4">{movie.tagline}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm mb-4">
              <span className="text-green-400 font-bold">★ {movie.vote_average ? movie.vote_average.toFixed(1) : "N/A"}</span>
              <span>{year(movie.release_date)}</span>
              <span>{runtime(movie.runtime)}</span>
              <span className="border border-white/40 px-1.5 rounded text-xs">HD</span>
            </div>
            <div className="flex flex-wrap gap-2 mb-5">
              {movie.genres.map((g) => {
                const known = GENRES.find((x) => x.id === g.id);
                return (
                  <button
                    key={g.id}
                    onClick={() => known && navigate(`/category/${known.key}`)}
                    className="px-3 py-1 rounded-full text-sm bg-white/10 hover:bg-[#e50914] transition-colors"
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
            <p className="text-lg text-gray-100 leading-relaxed mb-6">{movie.overview || "No description available."}</p>
            <div className="flex flex-wrap gap-3 mb-6">
              <button className="btn nf-btn-red btn-lg" onClick={() => showToast("Coming Soon – Streaming will be available soon.")}>
                ▶ Play
              </button>
              <button className="btn nf-btn-ghost btn-lg" onClick={() => toggleFavorite(movie)}>
                {isFavorite(movie.id) ? "✓ In My List" : "+ Add to My List"}
              </button>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm text-gray-300">
              <dt className="text-gray-500">Release date</dt><dd>{formatDate(movie.release_date)}</dd>
              {director && (<><dt className="text-gray-500">Director</dt><dd>{director.name}</dd></>)}
              <dt className="text-gray-500">Status</dt><dd>{movie.status}</dd>
            </dl>
          </div>
        </div>
      </section>

      {cast.length > 0 && (
        <section className="px-4 sm:px-12 py-8">
          <h2 className="text-2xl font-bold mb-4">Cast</h2>
          <div className="flex gap-4 overflow-x-auto nf-row pb-2">
            {cast.map((c) => (
              <button
                key={c.id}
                onClick={() => navigate(`/search?q=${encodeURIComponent(c.name)}`)}
                className="shrink-0 w-28 text-center group"
              >
                {c.profile_path ? (
                  <img src={img(c.profile_path, "w185")} alt={c.name} loading="lazy" className="w-28 h-28 rounded-full object-cover mb-2 group-hover:ring-2 ring-[#e50914] transition" />
                ) : (
                  <div className="w-28 h-28 rounded-full bg-[#2a2a2a] mb-2 flex items-center justify-center text-3xl">👤</div>
                )}
                <p className="text-sm font-medium leading-tight">{c.name}</p>
                <p className="text-xs text-gray-400 leading-tight">{c.character}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="pb-16">
        <MovieRow title="Similar Movies" movies={similar} />
      </div>
    </main>
  );
};

export default MovieDetails;
