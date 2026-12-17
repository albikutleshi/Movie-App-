import { useState } from "react";
import { api, img } from "../api/tmdb";
import { formatDate } from "../lib/format";
import { useAsync } from "../hooks/useAsync";
import ErrorMessage from "../components/ErrorMessage";
import MovieRow from "../components/MovieRow";

// Actor page: photo, bio and filmography (movies and series).
const Person = ({ personId }) => {
  const { data: p, loading, error } = useAsync(() => api.person(personId), `person-${personId}`);
  const [more, setMore] = useState(false);

  if (loading) return <div className="pt-28 px-5 sm:px-10"><div className="h-[50vh] rounded-2xl nf-shimmer" /></div>;
  if (error || !p) return <div className="pt-28 px-5 sm:px-10"><ErrorMessage message="Failed to load this person." /></div>;

  const movies = p.credits.filter((c) => c.media_type === "movie");
  const series = p.credits.filter((c) => c.media_type === "tv");
  const bio = p.biography || "No biography available.";
  const long = bio.length > 600;

  return (
    <main className="catalog-page min-h-screen pb-16 text-left">
      <section className="max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 pt-28 sm:pt-36 pb-8 grid md:grid-cols-[minmax(180px,260px)_1fr] gap-8 lg:gap-12">
        <div className="w-40 sm:w-56 md:w-full mx-auto md:mx-0">
          {img(p.profile_path, "h632") ? (
            <img src={img(p.profile_path, "h632")} alt={p.name} className="w-full aspect-[2/3] object-cover rounded-xl shadow-2xl ring-1 ring-white/15" />
          ) : (
            <div className="aspect-[2/3] rounded-xl bg-[#20252a] grid place-items-center text-5xl" aria-hidden="true">◉</div>
          )}
        </div>
        <div>
          <p className="catalog-eyebrow mb-3">{(p.known_for_department || "PERSON").toUpperCase()}</p>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-5">{p.name}</h1>
          <dl className="flex flex-wrap gap-x-10 gap-y-3 text-sm mb-6">
            {p.birthday && <div><dt className="text-gray-500">Born</dt><dd className="mt-1">{formatDate(p.birthday)}</dd></div>}
            {p.deathday && <div><dt className="text-gray-500">Died</dt><dd className="mt-1">{formatDate(p.deathday)}</dd></div>}
            {p.place_of_birth && <div><dt className="text-gray-500">Place of birth</dt><dd className="mt-1">{p.place_of_birth}</dd></div>}
          </dl>
          <p className="text-gray-200 leading-relaxed max-w-3xl whitespace-pre-line">{long && !more ? `${bio.slice(0, 600)}…` : bio}</p>
          {long && (
            <button className="mt-3 text-sm text-[#e3ad69] hover:underline" onClick={() => setMore((v) => !v)}>
              {more ? "Show less" : "Read more"}
            </button>
          )}
        </div>
      </section>
      <MovieRow title="Movies" subtitle={`${movies.length} titles, most popular first`} movies={movies.slice(0, 30)} />
      <MovieRow title="Series" subtitle={`${series.length} titles, most popular first`} movies={series.slice(0, 30)} />
    </main>
  );
};

export default Person;
