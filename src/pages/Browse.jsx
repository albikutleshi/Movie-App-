import { useEffect, useState } from "react";
import Spinner from "../components/Spinner";
import ErrorMessage from "../components/ErrorMessage";
import MovieCard from "../components/MovieCard";
import MovieDetailsModal from "../components/MovieDetailsModal";
import Pagination from "../components/Pagination";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import MovieRow from "../components/MovieRow";

function Browse({ user, onLogout }) {
  const [movies, setMovies] = useState([]);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("favorites")) ?? [];
    } catch {
      return [];
    }
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [view, setView] = useState("home"); // 'home' or 'favorites'
  const [rows, setRows] = useState({ trending: [], topRated: [], upcoming: [] });

  const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    const loadRows = async () => {
      try {
        const get = async (path) => {
          const res = await fetch(`https://api.themoviedb.org/3/${path}?api_key=${API_KEY}`);
          if (!res.ok) throw new Error("row failed");
          return (await res.json()).results;
        };
        const [trending, topRated, upcoming] = await Promise.all([
          get("trending/movie/week"),
          get("movie/top_rated"),
          get("movie/upcoming"),
        ]);
        setRows({ trending, topRated, upcoming });
      } catch {
        /* rows are optional */
      }
    };
    loadRows();
  }, [API_KEY]);

  useEffect(() => {
    if (view === "favorites") {
      return;
    }

    const fetchMovies = async () => {
      setLoading(true);
      setError(null);
      try {
        let url;
        if (searchTerm) {
          url = `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(
            searchTerm,
          )}&page=${page}`;
        } else {
          url = `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&page=${page}`;
        }
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to fetch movies");
        const data = await res.json();
        console.log(data);
        setMovies(data.results);
        setTotalPages(Math.min(data.total_pages || 0, 500)); // TMDB API max page limit
      } catch {
        setError("Failed to fetch movies.");
      } finally {
        setLoading(false);
      }
    };
    fetchMovies();
  }, [searchTerm, page, view, API_KEY]);

  const handleSearch = () => {
    setSearchTerm(searchInput.trim());
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  const openModal = async (movieId) => {
    setError(null);
    try {
      const res = await fetch(
        `https://api.themoviedb.org/3/movie/${movieId}?api_key=${API_KEY}`,
      );
      if (!res.ok) throw new Error("Failed to fetch movie details");
      const data = await res.json();
      setSelectedMovie(data);
    } catch {
      setError("Failed to fetch movie details.");
    }
  };

  const closeModal = () => setSelectedMovie(null);

  const toggleFavorite = (movie) => {
    const exists = favorites.some((f) => f.id === movie.id);
    if (exists) {
      setFavorites(favorites.filter((f) => f.id !== movie.id));
    } else {
      const favMovie = {
        id: movie.id,
        title: movie.title,
        poster_path: movie.poster_path,
        release_date: movie.release_date,
        overview: movie.overview,
        vote_average: movie.vote_average,
      };
      setFavorites([...favorites, favMovie]);
    }
  };

  const isFavorite = (movieId) => favorites.some((f) => f.id === movieId);

  const displayedMovies = view === "favorites" ? favorites : movies;
  const isHome = view === "home" && !searchTerm;
  const heroMovie = rows.trending[0] || movies[0];

  const goTo = (v) => {
    setView(v);
    if (v === "home") {
      setSearchInput("");
      setSearchTerm("");
      setPage(1);
    }
  };

  const onSearchFromNav = () => {
    setView("home");
    handleSearch();
  };

  return (
    <div className="min-h-screen w-full">
      <Navbar
        view={view}
        onViewChange={goTo}
        favoritesCount={favorites.length}
        term={searchInput}
        onTermChange={setSearchInput}
        onSearch={onSearchFromNav}
        user={user}
        onLogout={onLogout}
      />

      {isHome && (
        <>
          <Hero
            movie={heroMovie}
            onViewDetails={openModal}
            onToggleFavorite={toggleFavorite}
            isFavorite={heroMovie ? isFavorite(heroMovie.id) : false}
          />
          <div className="-mt-16 relative z-10">
            <MovieRow title="Trending Now" movies={rows.trending} onToggleFavorite={toggleFavorite} isFavorite={isFavorite} onViewDetails={openModal} />
            <MovieRow title="Top Rated" movies={rows.topRated} onToggleFavorite={toggleFavorite} isFavorite={isFavorite} onViewDetails={openModal} />
            <MovieRow title="Coming Soon" movies={rows.upcoming} onToggleFavorite={toggleFavorite} isFavorite={isFavorite} onViewDetails={openModal} />
          </div>
        </>
      )}

      <main className={`px-4 sm:px-12 flex flex-col items-center text-center ${isHome ? "" : "pt-24"}`}>
        <h2 className="w-full text-left text-xl sm:text-2xl font-bold mb-4">
          {view === "favorites"
            ? "My List"
            : searchTerm
              ? `Results for "${searchTerm}"`
              : "Popular on Movieflix"}
        </h2>

        {loading && <Spinner />}
        {error && <ErrorMessage message={error} />}
        {!loading && !error && displayedMovies.length === 0 && (
          <div>
            No movies found.{" "}
            {view === "favorites"
              ? "Add some to your favorites!"
              : "Try a different search."}
          </div>
        )}
        {!loading && !error && displayedMovies.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 w-full">
            {displayedMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onToggleFavorite={toggleFavorite}
                isFavorite={isFavorite(movie.id)}
                onViewDetails={openModal}
              />
            ))}
          </div>
        )}

        {view === "home" && totalPages > 1 && !loading && !error && (
          <div className="mt-6 mb-12">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </main>

      {selectedMovie && (
        <MovieDetailsModal
          movie={selectedMovie}
          onClose={closeModal}
          isFavorite={isFavorite(selectedMovie.id)}
          onToggleFavorite={() => toggleFavorite(selectedMovie)}
        />
      )}
    </div>
  );
}

export default Browse;
