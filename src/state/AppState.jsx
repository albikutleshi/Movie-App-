import { useCallback, useEffect, useMemo, useState } from "react";
import { AppStateContext } from "./context";
import Toast from "../components/Toast";

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

const MAX_PROFILES = 5;

// App-wide client state: My List, profiles, reminders, toasts.
// Everything is local (localStorage) until a backend is added; swap the
// storage calls here for API calls and the rest of the app stays unchanged.
export function AppStateProvider({ user, children }) {
  const [favorites, setFavorites] = useState(() => read("favorites", []));
  const [reminders, setReminders] = useState(() => read("movieflix_reminders", []));
  const [profiles, setProfiles] = useState(() => {
    const saved = read("movieflix_profiles", []);
    return saved.length ? saved : [{ id: "p1", name: user?.name?.split(" ")[0] || "Me", avatar: 0 }];
  });
  const [activeId, setActiveId] = useState(() => localStorage.getItem("movieflix_active_profile"));
  const [chosen, setChosen] = useState(() => sessionStorage.getItem("movieflix_profile_chosen") === "1");
  const [toast, setToast] = useState(null);

  useEffect(() => localStorage.setItem("favorites", JSON.stringify(favorites)), [favorites]);
  useEffect(() => localStorage.setItem("movieflix_reminders", JSON.stringify(reminders)), [reminders]);
  useEffect(() => localStorage.setItem("movieflix_profiles", JSON.stringify(profiles)), [profiles]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((message) => setToast({ message, id: Date.now() }), []);

  const value = useMemo(() => {
    const activeProfile = profiles.find((p) => p.id === activeId) ?? profiles[0];
    return {
      favorites,
      isFavorite: (id) => favorites.some((f) => f.id === id),
      toggleFavorite: (movie) =>
        setFavorites((list) =>
          list.some((f) => f.id === movie.id)
            ? list.filter((f) => f.id !== movie.id)
            : [
                ...list,
                {
                  id: movie.id,
                  title: movie.title,
                  poster_path: movie.poster_path,
                  backdrop_path: movie.backdrop_path,
                  release_date: movie.release_date,
                  overview: movie.overview,
                  vote_average: movie.vote_average,
                },
              ],
        ),

      reminders,
      hasReminder: (id) => reminders.some((r) => r.id === id),
      toggleReminder: (movie) =>
        setReminders((list) =>
          list.some((r) => r.id === movie.id)
            ? list.filter((r) => r.id !== movie.id)
            : [...list, { id: movie.id, title: movie.title, poster_path: movie.poster_path, release_date: movie.release_date }],
        ),

      profiles,
      activeProfile,
      chosen,
      canAddProfile: profiles.length < MAX_PROFILES,
      selectProfile: (id) => {
        setActiveId(id);
        localStorage.setItem("movieflix_active_profile", id);
        sessionStorage.setItem("movieflix_profile_chosen", "1");
        setChosen(true);
      },
      switchProfile: () => {
        sessionStorage.removeItem("movieflix_profile_chosen");
        setChosen(false);
      },
      addProfile: () =>
        setProfiles((list) =>
          list.length >= MAX_PROFILES
            ? list
            : [...list, { id: `p${Date.now()}`, name: `Profile ${list.length + 1}`, avatar: list.length % 6 }],
        ),
      updateProfile: (id, patch) => setProfiles((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p))),
      removeProfile: (id) => setProfiles((list) => (list.length > 1 ? list.filter((p) => p.id !== id) : list)),

      showToast,
    };
  }, [favorites, reminders, profiles, activeId, chosen, showToast]);

  return (
    <AppStateContext.Provider value={value}>
      {children}
      <Toast toast={toast} />
    </AppStateContext.Provider>
  );
}
