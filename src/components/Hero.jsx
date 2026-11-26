const Hero = ({ movie, onViewDetails, onToggleFavorite, isFavorite }) => {
  if (!movie) return null;
  const bg = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
    : null;
  return (
    <header
      className="relative w-full h-[60vh] sm:h-[80vh] flex items-end sm:items-center bg-cover bg-center"
      style={bg ? { backgroundImage: `url(${bg})` } : undefined}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#141414] to-transparent" />
      <div className="relative z-10 px-4 sm:px-12 max-w-2xl text-left pb-16 sm:pb-0">
        <h2 className="text-4xl sm:text-6xl font-extrabold mb-4 drop-shadow-lg">{movie.title}</h2>
        <p className="text-sm sm:text-lg text-gray-200 mb-6 line-clamp-3 drop-shadow">{movie.overview}</p>
        <div className="flex gap-3">
          <button className="btn nf-btn-red" onClick={() => onViewDetails(movie.id)}>
            ▶ Play / Details
          </button>
          <button className="btn nf-btn-ghost" onClick={() => onToggleFavorite(movie)}>
            {isFavorite ? "✓ In My List" : "+ My List"}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Hero;
