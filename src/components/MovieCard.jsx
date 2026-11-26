const MovieCard = ({ movie, onToggleFavorite, isFavorite, onViewDetails, compact = false }) => {
  const posterUrl = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : "https://via.placeholder.com/500x750?text=No+Image";

  return (
    <div className={`nf-card relative group rounded-md overflow-hidden shadow-lg ${compact ? "shrink-0 w-40 sm:w-52" : ""}`}>
      {/* Poster */}
      <img
        className={`w-full ${compact ? "h-60 sm:h-72" : "h-96"} object-cover group-hover:scale-110 duration-300`}
        src={posterUrl}
        alt={movie.title}
      />
      {/* Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/30 opacity-0 group-hover:opacity-100 duration-300 flex flex-col justify-center items-center text-center p-4">
        <h2 className="text-xl font-bold text-white mb-2">{movie.title}</h2>
        <p className="text-gray-300 mb-4">
          {movie.release_date ? movie.release_date.substring(0, 4) : "N/A"}
        </p>
        <div className="flex gap-2">
          <button
            className="btn btn-sm nf-btn-red"
            onClick={() => onViewDetails(movie.id)}
          >
            Details
          </button>
          <button
            onClick={() => onToggleFavorite(movie)}
            className={`btn btn-sm ${
              isFavorite ? "nf-btn-ghost" : "nf-btn-ghost"
            }`}
          >
            {isFavorite ? "Remove" : "Favorite"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
