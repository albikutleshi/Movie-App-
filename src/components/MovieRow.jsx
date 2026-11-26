import MovieCard from "./MovieCard";

const MovieRow = ({ title, movies, onToggleFavorite, isFavorite, onViewDetails }) => {
  if (!movies || movies.length === 0) return null;
  return (
    <section className="w-full mb-8 text-left">
      <h3 className="text-xl sm:text-2xl font-bold mb-3 px-4 sm:px-12">{title}</h3>
      <div className="flex gap-3 overflow-x-auto px-4 sm:px-12 py-4 nf-row">
        {movies.map((movie) => (
          <MovieCard
            key={movie.id}
            movie={movie}
            compact
            onToggleFavorite={onToggleFavorite}
            isFavorite={isFavorite(movie.id)}
            onViewDetails={onViewDetails}
          />
        ))}
      </div>
    </section>
  );
};

export default MovieRow;
