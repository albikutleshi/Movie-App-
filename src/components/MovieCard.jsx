import { img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { year } from "../lib/format";
import { useAppState } from "../state/useAppState";

// Poster card. Optional `progress` (0-1) shows a red progress bar,
// optional `badge` shows a small label (e.g. DEMO).
const MovieCard = ({ movie, compact = false, progress, badge }) => {
  const { isFavorite, toggleFavorite } = useAppState();
  const fav = isFavorite(movie.id);
  const poster = img(movie.poster_path) || "https://via.placeholder.com/500x750?text=No+Image";
  const open = () => navigate(`/movie/${movie.id}`);

  return (
    <div
      className={`nf-card relative group rounded-md overflow-hidden shadow-lg ${compact ? "shrink-0 w-40 sm:w-52" : ""}`}
    >
      <img
        className={`w-full ${compact ? "h-60 sm:h-72" : "h-80 sm:h-96"} object-cover group-hover:scale-110 duration-300 cursor-pointer`}
        src={poster}
        alt={movie.title}
        loading="lazy"
        decoding="async"
        onClick={open}
      />
      {badge && (
        <span className="absolute top-2 left-2 text-[10px] font-bold tracking-wider bg-[#e50914] px-2 py-0.5 rounded">
          {badge}
        </span>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/30 opacity-0 group-hover:opacity-100 duration-300 flex flex-col justify-end items-center text-center p-3 pointer-events-none">
        <h2 className="text-base sm:text-lg font-bold text-white mb-1">{movie.title}</h2>
        <p className="text-gray-300 text-sm mb-3">
          {year(movie.release_date)}
          {movie.vote_average ? ` · ★ ${movie.vote_average.toFixed(1)}` : ""}
        </p>
        <div className="flex gap-2 pointer-events-auto">
          <button className="btn btn-sm nf-btn-red" onClick={open}>
            Details
          </button>
          <button className="btn btn-sm nf-btn-ghost" onClick={() => toggleFavorite(movie)}>
            {fav ? "✓ My List" : "+ My List"}
          </button>
        </div>
      </div>
      {typeof progress === "number" && (
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/25">
          <div className="h-full bg-[#e50914]" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
};

export default MovieCard;
