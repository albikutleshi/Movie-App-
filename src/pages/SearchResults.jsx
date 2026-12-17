import { useState } from "react";
import { api, img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { useAsync } from "../hooks/useAsync";
import ErrorMessage from "../components/ErrorMessage";
import MovieGrid from "../components/MovieGrid";
import MovieRow from "../components/MovieRow";
import Pagination from "../components/Pagination";

const SearchResults = ({ query }) => {
  const [pageState, setPageState] = useState({ q: query, page: 1 });
  const page = pageState.q === query ? pageState.page : 1;
  const { data, loading, error } = useAsync(() => api.smartSearch(query, page), `${query}-${page}`);

  return (
    <main className="pt-28 px-4 sm:px-12 pb-16 min-h-screen text-left">
      <h1 className="text-3xl font-bold mb-1">Results for “{query}”</h1>
      <p className="text-gray-400 mb-6">Searching movies, series, actors and genres</p>
      {error && <ErrorMessage message="Search failed. Please try again." />}
      {loading && <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">{Array.from({ length: 10 }, (_, i) => <div key={i} className="h-80 rounded-md nf-shimmer" />)}</div>}
      {data && !loading && (
        <>
          {data.genre && (
            <section className="mb-10 -mx-4 sm:-mx-12">
              <MovieRow title={`${data.genre.name} movies`} movies={data.genre.results}>
                <button className="text-sm text-[#e50914] hover:underline" onClick={() => navigate(`/category/${data.genre.key}`)}>
                  Browse all {data.genre.name}
                </button>
              </MovieRow>
            </section>
          )}
          {data.actors.map((a) => (
            <section key={a.id} className="mb-10 -mx-4 sm:-mx-12">
              <MovieRow title={`Starring ${a.name}`} movies={a.movies}>
                <div className="flex items-center gap-3 mt-2">
                  {a.profile_path && <img src={img(a.profile_path, "w92")} alt={a.name} className="w-10 h-10 rounded-full object-cover" />}
                  <span className="text-sm text-gray-400">Known for</span>
                </div>
              </MovieRow>
            </section>
          ))}
          {data.series?.results.length > 0 && (
            <section className="mb-12">
              <h2 className="text-xl font-bold mb-4">Series</h2>
              <MovieGrid movies={data.series.results} />
            </section>
          )}
          {data.titles.results.length > 0 && (
            <section>
              <h2 className="text-xl font-bold mb-4">Movies</h2>
              <MovieGrid movies={data.titles.results} />
              {data.titles.totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <Pagination currentPage={page} totalPages={data.titles.totalPages} onPageChange={(p) => setPageState({ q: query, page: p })} />
                </div>
              )}
            </section>
          )}
          {!data.genre && data.actors.length === 0 && data.titles.results.length === 0 && data.series?.results.length === 0 && (
            <div className="text-center py-24">
              <p className="text-xl mb-2">No results found</p>
              <p className="text-gray-400">Try a different title, actor, or genre like “Comedy”.</p>
            </div>
          )}
        </>
      )}
    </main>
  );
};

export default SearchResults;
