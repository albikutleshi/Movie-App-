import { useEffect, useRef, useState } from "react";
import { api, GENRES, img } from "../api/tmdb";
import { navigate } from "../lib/router";
import { useAppState } from "../state/useAppState";
import NotificationBell from "./NotificationBell";
import ProfileAvatar from "./ProfileAvatar";

const Navbar = ({ route, user, onLogout, onSignUp }) => {
  const { favorites, activeProfile, switchProfile, isAdmin } = useAppState();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false); // mobile menu
  const [catOpen, setCatOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSug, setShowSug] = useState(false);
  const timer = useRef(null);
  const page = route.parts[0] ?? "home";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onType = (value) => {
    setTerm(value);
    clearTimeout(timer.current);
    if (value.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    timer.current = setTimeout(async () => {
      try {
        setSuggestions(await api.suggest(value.trim()));
        setShowSug(true);
      } catch {
        setSuggestions([]);
      }
    }, 300);
  };

  const go = (to) => {
    setMenu(false);
    setCatOpen(false);
    setProfileOpen(false);
    setShowSug(false);
    navigate(to);
  };

  const search = (q) => {
    const v = q.trim();
    if (!v) return;
    setTerm(v);
    go(`/search?q=${encodeURIComponent(v)}`);
  };

  const link = (to, label, active) => (
    <button
      onClick={() => go(to)}
      className={`text-sm sm:text-base transition-colors text-left ${active ? "text-white font-bold" : "text-gray-300 hover:text-gray-100"}`}
    >
      {label}
    </button>
  );

  const links = (
    <>
      {link("/", "Home", page === "home")}
      {link("/series", "Series", page === "series")}
      <div className="relative">
        <button
          onClick={() => setCatOpen(!catOpen)}
          className={`text-sm sm:text-base ${page === "category" ? "text-white font-bold" : "text-gray-300 hover:text-gray-100"}`}
        >
          Categories ▾
        </button>
        {catOpen && (
          <div className="sm:absolute mt-2 sm:w-44 bg-[#181818] border border-white/15 rounded-md p-2 grid gap-1 shadow-2xl z-50">
            {GENRES.map((g) => (
              <button key={g.key} onClick={() => go(`/category/${g.key}`)} className="text-left text-sm px-3 py-1.5 rounded hover:bg-[#e50914]">
                {g.name}
              </button>
            ))}
          </div>
        )}
      </div>
      {link("/coming-soon", "Coming Soon", page === "coming-soon")}
      {link("/list", `My List (${favorites.length})`, page === "list")}
      {isAdmin && link("/admin", "Admin", page === "admin")}
    </>
  );

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${scrolled || menu ? "bg-[#141414]" : "nf-navbar"}`}>
      <div className="flex items-center justify-between gap-3 px-4 sm:px-12 py-3">
        <div className="flex items-center gap-4 lg:gap-8">
          <button className="lg:hidden text-2xl" aria-label="Menu" onClick={() => setMenu(!menu)}>
            ☰
          </button>
          <span className="nf-logo text-3xl sm:text-4xl cursor-pointer select-none" onClick={() => go("/")}>
            MOVIEFLIX
          </span>
          <div className="hidden lg:flex items-center gap-6">{links}</div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="relative">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                search(term);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={term}
                onChange={(e) => onType(e.target.value)}
                onFocus={() => setShowSug(true)}
                onBlur={() => setTimeout(() => setShowSug(false), 150)}
                placeholder="Titles, actors, genres"
                aria-label="Search"
                className="input input-sm nf-input w-28 sm:w-64"
              />
              <button type="submit" className="btn btn-sm nf-btn-red hidden sm:inline-flex">
                Search
              </button>
            </form>
            {showSug && suggestions.length > 0 && (
              <ul className="absolute right-0 mt-2 w-72 bg-[#181818] border border-white/15 rounded-md shadow-2xl overflow-hidden pw-rise z-50">
                {suggestions.map((s) => (
                  <li key={`${s.media_type}${s.id}`}>
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => (s.media_type === "person" ? search(s.name) : go(`/${s.media_type === "tv" ? "tv" : "movie"}/${s.id}`))}
                      className="w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-white/10"
                    >
                      <img src={img(s.poster_path || s.profile_path, "w92")} alt="" className="w-8 h-12 object-cover rounded" />
                      <span className="text-sm">
                        {s.title || s.name}
                        <span className="block text-xs text-gray-400">{s.media_type === "tv" ? "Series" : s.media_type === "movie" ? "Movie" : "Actor"}</span>
                      </span>
                    </button>
                  </li>
                ))}
                <li>
                  <button onMouseDown={(e) => e.preventDefault()} onClick={() => search(term)} className="w-full text-left px-3 py-2 text-sm text-[#e50914] hover:bg-white/10">
                    See all results for “{term}”
                  </button>
                </li>
              </ul>
            )}
          </div>

          <NotificationBell />

          <div className="relative">
            <button onClick={() => setProfileOpen(!profileOpen)} aria-label="Profile menu" className="flex items-center gap-1">
              <ProfileAvatar profile={activeProfile} />
              <span className="text-xs hidden sm:inline">▾</span>
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-3 w-52 bg-[#181818] border border-white/15 rounded-md shadow-2xl p-2 text-left pw-rise">
                <p className="px-3 py-2 text-sm font-semibold">{activeProfile.name}</p>
                {user?.isGuest ? (
                  <p className="px-3 pb-2 text-xs text-gray-400">Guest mode: your list is saved only in this browser and is not synced across devices.</p>
                ) : (
                  <p className="px-3 pb-2 text-xs text-gray-400 truncate">{user?.email}</p>
                )}
                <button
                  onClick={() => {
                    switchProfile();
                    go("/profiles");
                  }}
                  className="w-full text-left text-sm px-3 py-2 rounded hover:bg-white/10"
                >
                  Switch / edit profiles
                </button>
                {user?.isGuest && (
                  <button onClick={onSignUp} className="w-full text-left text-sm px-3 py-2 rounded hover:bg-white/10 text-[#e50914] font-semibold">
                    Create free account
                  </button>
                )}
                <button onClick={onLogout} className="w-full text-left text-sm px-3 py-2 rounded hover:bg-white/10">
                  {user?.isGuest ? "Exit guest mode" : "Sign out"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      {menu && <div className="lg:hidden flex flex-col gap-4 px-6 pb-5 pt-2">{links}</div>}
    </nav>
  );
};

export default Navbar;
