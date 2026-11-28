import { navigate } from "../lib/router";
import { useAppState } from "../state/useAppState";
import MovieGrid from "../components/MovieGrid";

const MyList = () => {
  const { favorites } = useAppState();
  return (
    <main className="pt-28 px-4 sm:px-12 pb-16 min-h-screen text-left">
      <h1 className="text-3xl font-bold mb-1">My List</h1>
      <p className="text-gray-400 mb-6">{favorites.length} {favorites.length === 1 ? "title" : "titles"} saved on this device</p>
      {favorites.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-xl mb-2">Your list is empty</p>
          <p className="text-gray-400 mb-6">Tap “+ My List” on any movie to save it here.</p>
          <button className="btn nf-btn-red" onClick={() => navigate("/")}>Browse movies</button>
        </div>
      ) : (
        <MovieGrid movies={favorites} />
      )}
    </main>
  );
};

export default MyList;
