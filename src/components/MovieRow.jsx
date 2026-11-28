import { useRef } from "react";
import MovieCard from "./MovieCard";

const Skeleton = () => (
  <div className="shrink-0 w-40 sm:w-52 h-60 sm:h-72 rounded-md nf-shimmer" />
);

// Horizontal carousel with arrow buttons. `progressOf(movie)` / `badge` are optional.
const MovieRow = ({ title, subtitle, movies, loading = false, progressOf, badge, children }) => {
  const track = useRef(null);
  const scroll = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: "smooth" });

  if (!loading && (!movies || movies.length === 0)) return null;

  return (
    <section className="w-full mb-8 text-left group/row">
      <div className="px-4 sm:px-12 mb-1">
        <h3 className="text-xl sm:text-2xl font-bold">{title}</h3>
        {subtitle && <p className="text-sm text-gray-400">{subtitle}</p>}
        {children}
      </div>
      <div className="relative">
        <button
          aria-label="Scroll left"
          onClick={() => scroll(-1)}
          className="nf-arrow left-0 hidden sm:flex"
        >
          ‹
        </button>
        <div ref={track} className="flex gap-3 overflow-x-auto px-4 sm:px-12 py-4 nf-row scroll-smooth">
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
    </section>
  );
};

export default MovieRow;
