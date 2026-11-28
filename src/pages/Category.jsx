import { useState } from "react";
import { api, GENRES } from "../api/tmdb";
import { useAsync } from "../hooks/useAsync";
import CategoryChips from "../components/CategoryChips";
import ErrorMessage from "../components/ErrorMessage";
import MovieGrid from "../components/MovieGrid";
import Pagination from "../components/Pagination";

const Category = ({ categoryKey }) => {
  const genre = GENRES.find((g) => g.key === categoryKey);
  const [sort, setSort] = useState("popular");
  const [pageState, setPageState] = useState({ key: categoryKey, page: 1 });
  // Reset to page 1 whenever the category changes.
  const page = pageState.key === categoryKey ? pageState.page : 1;
  const { data, loading, error } = useAsync(
    () => (genre ? api.byGenre(genre.id, page, sort) : Promise.resolve({ results: [], totalPages: 0 })),
    `${categoryKey}-${page}-${sort}`,
  );

  return (
    <main className="pt-28 px-4 sm:px-12 pb-16 min-h-screen text-left">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <h1 className="text-3xl font-bold">{genre ? genre.name : "Category not found"}</h1>
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPageState({ key: categoryKey, page: 1 });
          }}
          className="select select-sm nf-input w-44"
          aria-label="Sort"
        >
          <option value="popular">Most popular</option>
          <option value="rating">Top rated</option>
          <option value="newest">Newest</option>
        </select>
      </div>
      <CategoryChips active={categoryKey} />
      <div className="mt-6">
        {error && <ErrorMessage message="Failed to load movies." />}
        {loading && <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">{Array.from({ length: 10 }, (_, i) => <div key={i} className="h-80 rounded-md nf-shimmer" />)}</div>}
        {!loading && data && <MovieGrid movies={data.results} />}
        {!loading && data && data.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={(p) => setPageState({ key: categoryKey, page: p })} />
          </div>
        )}
      </div>
    </main>
  );
};

export default Category;
