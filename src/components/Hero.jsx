import { img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { useAppState } from "../state/useAppState";

const Hero = ({ movie }) => {
  const { isFavorite, toggleFavorite } = useAppState();
  if (!movie) return <div className="w-full h-[60vh] sm:h-[80vh] nf-shimmer" />;
  const bg = img(movie.backdrop_path, "original");
  return (
    <header
      className="relative w-full h-[60vh] sm:h-[80vh] flex items-end sm:items-center bg-cover bg-center"
      style={bg ? { backgroundImage: `url(${bg})` } : undefined}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#141414] to-transparent" />
      <div className="relative z-10 px-4 sm:px-12 max-w-2xl text-left pb-16 sm:pb-0 pw-rise">
        <h2 className="text-4xl sm:text-6xl font-extrabold mb-4 drop-shadow-lg">{movie.title}</h2>
        <p className="text-sm sm:text-lg text-gray-200 mb-6 line-clamp-3 drop-shadow">{movie.overview}</p>
        <div className="flex gap-3">
          <button className="btn nf-btn-red" onClick={() => navigate(`/movie/${movie.id}`)}>
            ▶ Play / Details
          </button>
          <button className="btn nf-btn-ghost" onClick={() => toggleFavorite(movie)}>
            {isFavorite(movie.id) ? "✓ In My List" : "+ My List"}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Hero;
