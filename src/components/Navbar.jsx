import { useEffect, useState } from "react";

const Navbar = ({ view, onViewChange, favoritesCount, term, onTermChange, onSearch, user, onLogout }) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const link = (key, label) => (
    <button
      onClick={() => onViewChange(key)}
      className={`text-sm sm:text-base transition-colors ${
        view === key ? "text-white font-bold" : "text-gray-300 hover:text-gray-100"
      }`}
    >
      {label}
    </button>
  );

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 sm:px-12 py-3 transition-colors duration-300 ${
        scrolled ? "bg-[#141414]" : "nf-navbar"
      }`}
    >
      <div className="flex items-center gap-4 sm:gap-8">
        <span
          className="nf-logo text-3xl sm:text-4xl cursor-pointer select-none"
          onClick={() => onViewChange("home")}
        >
          MOVIEFLIX
        </span>
        <div className="flex items-center gap-4 sm:gap-6">
          {link("home", "Home")}
          {link("favorites", `My List (${favoritesCount})`)}
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearch();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={term}
          onChange={(e) => onTermChange(e.target.value)}
          placeholder="Titles, people, genres"
          className="input input-sm nf-input w-32 sm:w-64"
        />
        <button type="submit" className="btn btn-sm nf-btn-red">
          Search
        </button>
        {user && (
          <button type="button" onClick={onLogout} className="btn btn-sm nf-btn-ghost hidden sm:inline-flex" title={user.email}>
            Sign out
          </button>
        )}
      </form>
    </nav>
  );
};

export default Navbar;
