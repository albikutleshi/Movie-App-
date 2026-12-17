import { img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { year } from "../lib/format";
import { useAppState } from "../state/useAppState";

// Poster card. Optional `progress` (0-1) shows a red progress bar,
// optional `badge` shows a small label (e.g. DEMO).
const MovieCard = ({ movie, compact = false, progress, badge }) => {
  const { isFavorite, toggleFavorite } = useAppState();
  const fav = isFavorite(movie.id);
  const poster = img(movie.poster_path);
  const isSeries = movie.media_type === "tv";
  const open = () => navigate(`/${isSeries ? "tv" : "movie"}/${movie.id}`);
  const label = badge ?? (isSeries ? "SERIES" : null);

  return (
    <div
      className={`catalog-card relative group rounded-xl overflow-hidden ${compact ? "shrink-0 w-[148px] sm:w-52 snap-start" : ""}`}
    >
      <button type="button" onClick={open} aria-label={`View ${movie.title} details`} className="block w-full text-left">
        {poster ? (
          <img
            className="w-full aspect-[2/3] object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            src={poster}
            alt=""
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="w-full aspect-[2/3] bg-gradient-to-br from-slate-700 to-slate-950 flex items-center justify-center p-4 text-center text-sm text-gray-300">
            {movie.title}
          </div>
        )}
      </button>
      {label && (
        <span className="absolute top-2 left-2 text-[10px] font-bold tracking-wider bg-[#e3ad69] text-[#17120d] px-2 py-0.5 rounded-full">
          {label}
        </span>
      )}
      <div className="catalog-card-info p-3 sm:p-4">
        <h3 className="text-sm sm:text-base font-semibold leading-snug line-clamp-2 min-h-[2.5rem]">{movie.title}</h3>
        <p className="text-gray-400 text-xs sm:text-sm mt-1">
          {year(movie.release_date)}
          {movie.vote_average ? ` · ★ ${movie.vote_average.toFixed(1)}` : ""}
        </p>
        <div className="flex gap-2 mt-3">
          <button className="btn btn-xs sm:btn-sm catalog-cta" onClick={open}>
            Details
          </button>
          <button className="btn btn-xs sm:btn-sm nf-btn-ghost" onClick={() => toggleFavorite(movie)} aria-label={`${fav ? "Remove" : "Add"} ${movie.title} ${fav ? "from" : "to"} My List`}>
            {fav ? "✓ My List" : "+ My List"}
          </button>
        </div>
      </div>
      {typeof progress === "number" && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-white/30">
          <div className="h-full bg-[#e3ad69]" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
};

export default MovieCard;
