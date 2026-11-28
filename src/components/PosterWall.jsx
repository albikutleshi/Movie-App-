import { useEffect, useState } from "react";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

// Full-screen poster collage with a dark cinematic overlay.
const PosterWall = ({ children }) => {
  const [posters, setPosters] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const pages = await Promise.all(
          [1, 2, 3].map((p) =>
            fetch(`https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&page=${p}`).then((r) => {
              if (!r.ok) throw new Error("x");
              return r.json();
            }),
          ),
        );
        const list = pages.flatMap((p) => p.results).filter((m) => m.poster_path).map((m) => m.poster_path);
        if (!cancelled) setPosters(list.slice(0, 60));
      } catch {
        /* falls back to gradient background */
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-black">
      <div
        className="absolute -inset-[15%] grid grid-cols-5 sm:grid-cols-7 lg:grid-cols-10 gap-2 opacity-70 pw-tilt"
        aria-hidden="true"
      >
        {posters.map((p, i) => (
          <img
            key={p + i}
            src={`https://image.tmdb.org/t/p/w185${p}`}
            alt=""
            loading={i < 16 ? "eager" : "lazy"}
            decoding="async"
            className="w-full aspect-[2/3] object-cover rounded-sm pw-fade"
            style={{ animationDelay: `${(i % 12) * 80}ms` }}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-black/65" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/90 via-black/30 to-black" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(229,9,20,.18),transparent_60%)]" />
      <div className="relative z-10 min-h-screen flex flex-col">{children}</div>
    </div>
  );
};

export default PosterWall;
