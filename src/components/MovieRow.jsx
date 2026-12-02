import { useRef } from "react";
import MovieCard from "./MovieCard";

const Skeleton = () => <div className="shrink-0 w-[148px] sm:w-52 aspect-[2/3] rounded-xl nf-shimmer" />;

// Horizontal carousel with arrow buttons. `progressOf(movie)` / `badge` are optional.
const MovieRow = ({ title, subtitle, movies, loading = false, progressOf, badge, emptyContent, statusMessage, children }) => {
  const track = useRef(null);
  const scroll = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: "smooth" });

  const hasMovies = Boolean(movies?.length);
  if (!loading && !hasMovies && !emptyContent) return null;

  return (
    <section className="catalog-row w-full mb-8 sm:mb-12 text-left group/row">
      <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 mb-1">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs sm:text-sm text-gray-400 mt-1">{subtitle}</p>}
        {children}
        {statusMessage && <p role="status" className="text-xs text-amber-200 mt-2">{statusMessage}</p>}
      </div>
      {!loading && !hasMovies ? (
        <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-4">{emptyContent}</div>
      ) : (
        <div className="relative">
          <button
            aria-label="Scroll left"
            onClick={() => scroll(-1)}
            className="nf-arrow left-0 hidden sm:flex"
          >
            ‹
          </button>
          <div
            ref={track}
            className="max-w-[1600px] mx-auto flex gap-3 sm:gap-4 overflow-x-auto px-5 sm:px-10 lg:px-16 py-4 nf-row scroll-smooth snap-x snap-mandatory"
          >
            {loading
              ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} />)
              : movies.map((m) => (
                  <MovieCard key={m.id} movie={m} compact progress={progressOf?.(m)} badge={badge} />
                ))}
          </div>
          <button
            aria-label="Scroll right"
            onClick={() => scroll(1)}
            className="nf-arrow right-0 hidden sm:flex"
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
};

export default MovieRow;
