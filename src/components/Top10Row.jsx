import { useRef } from "react";
import { img } from "../api/tmdb";
import { navigate } from "../lib/router";

// Netflix-style "Top 10" row with big rank numbers.
const Top10Row = ({ title, subtitle, movies, loading = false }) => {
  const track = useRef(null);
  const items = (movies ?? []).slice(0, 10);
  if (!loading && items.length === 0) return null;

  return (
    <section className="catalog-row w-full mb-8 sm:mb-12 text-left">
      <div className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 mb-1">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs sm:text-sm text-gray-400 mt-1">{subtitle}</p>}
      </div>
      <div ref={track} className="max-w-[1600px] mx-auto flex gap-2 sm:gap-4 overflow-x-auto px-5 sm:px-10 lg:px-16 py-4 nf-row">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <div key={i} className="shrink-0 w-52 sm:w-64 aspect-[2/3] rounded-xl nf-shimmer" />)
          : items.map((m, i) => (
              <button
                key={m.id}
                onClick={() => navigate(`/${m.media_type === "tv" ? "tv" : "movie"}/${m.id}`)}
                aria-label={`Number ${i + 1}: ${m.title}`}
                className="shrink-0 flex items-end group"
              >
                <span
                  aria-hidden="true"
                  className="text-[7rem] sm:text-[10rem] leading-[0.8] font-black text-transparent select-none -mr-2 sm:-mr-6 z-0"
                  style={{ WebkitTextStroke: "3px #6b7280" }}
                >
                  {i + 1}
                </span>
                <img
                  src={img(m.poster_path)}
                  alt=""
                  loading="lazy"
                  className="relative z-10 w-28 sm:w-40 aspect-[2/3] object-cover rounded-lg ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
      </div>
    </section>
  );
};

export default Top10Row;
