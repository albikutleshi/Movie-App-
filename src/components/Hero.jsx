import { img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { year } from "../lib/format";
import { useAppState } from "../state/useAppState";

const Hero = ({ movie }) => {
  const { isFavorite, toggleFavorite } = useAppState();
  if (!movie) return <div className="catalog-hero w-full h-[68vh] sm:h-[82vh] nf-shimmer" />;
  const bg = img(movie.backdrop_path, "original");
  return (
    <header
      className="catalog-hero relative w-full min-h-[76vh] sm:min-h-[88vh] flex items-end sm:items-center bg-cover bg-center"
      style={bg ? { backgroundImage: `url(${bg})` } : undefined}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[#080a0c]/95 via-[#080a0c]/65 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d0f] via-transparent to-black/20" />
      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 pt-28 pb-24 sm:pb-28 text-left pw-rise">
        <p className="catalog-eyebrow mb-4">THE MOVIEFLIX EDIT · FEATURED FILM</p>
        <h1 className="max-w-3xl text-4xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.02] tracking-tight mb-5 drop-shadow-lg">
          {movie.title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-200 mb-4">
          {year(movie.release_date) && <span>{year(movie.release_date)}</span>}
          {movie.vote_average > 0 && <span className="text-amber-300">★ {movie.vote_average.toFixed(1)} TMDB</span>}
          {movie.genres?.slice(0, 3).map((genre) => <span key={genre.id}>{genre.name}</span>)}
        </div>
        <p className="max-w-2xl text-sm sm:text-lg text-gray-200 leading-relaxed mb-7 line-clamp-4 drop-shadow">
          {movie.overview || "A story worth discovering."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="btn catalog-cta px-6" onClick={() => navigate(`/movie/${movie.id}`)}>
            Discover film <span aria-hidden="true">→</span>
          </button>
          <button className="btn nf-btn-ghost border border-white/20" onClick={() => toggleFavorite(movie)}>
            {isFavorite(movie.id) ? "✓ In your list" : "+ Add to My List"}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Hero;
