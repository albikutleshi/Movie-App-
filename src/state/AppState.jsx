import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppStateContext } from "./context";
import Toast from "../components/Toast";
import Spinner from "../components/Spinner";
import { GENRES, applyRememberedTypes, rememberMediaType, setHiddenIds } from "../api/tmdb";
import { createBackend } from "../services/backend";

const MAX_PROFILES = 5;

// App-wide state for the signed-in user: My List, profiles, reminders, history, account.
// All persistence goes through `backend` (Supabase when configured, localStorage in demo mode).
// Updates are optimistic: the UI changes instantly and rolls back with a message if saving fails.
export function AppStateProvider({ user, children }) {
  const backend = useMemo(() => createBackend(user), [user]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const [favorites, setFavorites] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [profilePreferences, setProfilePreferences] = useState({});
  const [profilePreferencesAvailable, setProfilePreferencesAvailable] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [history, setHistory] = useState([]);
  const [account, setAccount] = useState({ role: "user", is_suspended: false });
  const [catalog, setCatalog] = useState({ hidden: [], featured: [] });
  const [chosen, setChosen] = useState(() => sessionStorage.getItem("movieflix_profile_chosen") === "1");
  const [toast, setToast] = useState(null);
  const pending = useRef({});
  const timers = useRef({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const d = await backend.load();
        if (cancelled) return;
        setHiddenIds(d.catalog.hidden);
        setFavorites(applyRememberedTypes(d.favorites));
        setReminders(d.reminders);
        setProfiles(d.profiles);
        setActiveId(d.activeProfileId);
        setProfilePreferences(d.profilePreferences);
        setProfilePreferencesAvailable(d.profilePreferencesAvailable ?? true);
        setHistory(d.history);
        setAccount(d.account);
        setCatalog(d.catalog);
        setStatus("ready");
      } catch (e) {
        if (!cancelled) {
          setLoadError(e.message);
          setStatus("error");
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [backend, attempt]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((message) => setToast({ message, id: Date.now() }), []);

  // Save in the background; on failure undo the optimistic change.
  const persist = useCallback(
    async (save, rollback) => {
      try {
        await save();
      } catch (e) {
        console.error(e);
        rollback?.();
        showToast("Couldn't save that change. Please try again.");
      }
    },
    [showToast],
  );

  const value = useMemo(() => {
    const activeProfile = profiles.find((p) => p.id === activeId) ?? profiles[0];
    const activePreferences = profilePreferences[activeProfile?.id];
    return {
      account,
      isAdmin: account.role === "admin" && !account.is_suspended,
      catalog,
      profilePreferencesAvailable,
      favoriteGenres: activePreferences?.favoriteGenres ?? [],
      genreSetupCompleted: activePreferences?.setupCompleted ?? false,
      saveFavoriteGenres: async (genreIds) => {
        if (!profilePreferencesAvailable) {
          throw new Error("Profile preferences are unavailable until the database migration is applied.");
        }
        if (!activeProfile) throw new Error("Choose a profile before saving preferences.");
        const supported = new Set(GENRES.map((genre) => genre.id));
        const favoriteGenres = [...new Set(genreIds)].filter((id) => supported.has(id)).slice(0, 9);
        await backend.saveProfilePreferences(activeProfile.id, favoriteGenres);
        setProfilePreferences((current) => ({
          ...current,
          [activeProfile.id]: { favoriteGenres, setupCompleted: true },
        }));
      },

      favorites,
      isFavorite: (id) => favorites.some((f) => f.id === id),
      toggleFavorite: (movie) => {
        const existing = favorites.find((f) => f.id === movie.id);
        if (existing) {
          setFavorites((l) => l.filter((f) => f.id !== movie.id));
          persist(() => backend.removeFavorite(movie.id), () => setFavorites((l) => [...l, existing]));
        } else {
          const fav = {
            id: movie.id,
            media_type: movie.media_type === "tv" ? "tv" : "movie",
            title: movie.title,
            poster_path: movie.poster_path,
            backdrop_path: movie.backdrop_path,
            release_date: movie.release_date,
            overview: movie.overview,
            vote_average: movie.vote_average,
          };
          rememberMediaType(movie.id, fav.media_type);
          setFavorites((l) => [...l, fav]);
          persist(() => backend.addFavorite(fav), () => setFavorites((l) => l.filter((f) => f.id !== fav.id)));
        }
      },

      reminders,
      hasReminder: (id) => reminders.some((r) => r.id === id),
      toggleReminder: (movie) => {
        const existing = reminders.find((r) => r.id === movie.id);
        if (existing) {
          setReminders((l) => l.filter((r) => r.id !== movie.id));
          persist(() => backend.removeReminder(movie.id), () => setReminders((l) => [...l, existing]));
        } else {
          const r = { id: movie.id, title: movie.title, poster_path: movie.poster_path, release_date: movie.release_date };
          setReminders((l) => [...l, r]);
          persist(() => backend.addReminder(r), () => setReminders((l) => l.filter((x) => x.id !== r.id)));
        }
      },

      profiles,
      activeProfile,
      chosen,
      canAddProfile: profiles.length < MAX_PROFILES,
      selectProfile: (id) => {
        setActiveId(id);
        sessionStorage.setItem("movieflix_profile_chosen", "1");
        setChosen(true);
        persist(() => backend.setActiveProfile(id));
      },
      switchProfile: () => {
        sessionStorage.removeItem("movieflix_profile_chosen");
        setChosen(false);
      },
      addProfile: () => {
        if (profiles.length >= MAX_PROFILES) return;
        const p = { id: crypto.randomUUID(), name: `Profile ${profiles.length + 1}`, avatar: profiles.length % 6 };
        setProfiles((l) => [...l, p]);
        persist(() => backend.addProfile(p), () => setProfiles((l) => l.filter((x) => x.id !== p.id)));
      },
      // Edits apply instantly; saving is debounced so typing a name doesn't write on every key.
      updateProfile: (id, patch) => {
        setProfiles((l) => l.map((p) => (p.id === id ? { ...p, ...patch } : p)));
        pending.current[id] = { ...pending.current[id], ...patch };
        clearTimeout(timers.current[id]);
        timers.current[id] = setTimeout(() => {
          const send = { ...pending.current[id] };
          delete pending.current[id];
          if (send.name !== undefined && !send.name.trim()) return; // never save an empty name
          persist(() => backend.updateProfile(id, send));
        }, 500);
      },
      removeProfile: (id) => {
        if (profiles.length <= 1) return;
        const removed = profiles.find((p) => p.id === id);
        const rest = profiles.filter((p) => p.id !== id);
        setProfiles(rest);
        if (activeId === id) {
          setActiveId(rest[0].id);
          persist(() => backend.setActiveProfile(rest[0].id));
        }
        persist(() => backend.removeProfile(id), () => setProfiles((l) => [...l, removed]));
      },

      history: history.filter((h) => !h.profile_id || h.profile_id === activeProfile?.id),
      recordProgress: async (movie, playback) => {
        if (!activeProfile) return;
        const progress = playback.duration_seconds > 0
          ? playback.playback_position_seconds / playback.duration_seconds
          : 0;
        const entry = {
          id: movie.id,
          title: movie.title,
          poster_path: movie.poster_path,
          backdrop_path: movie.backdrop_path,
          progress,
          video_provider: playback.video_provider,
          video_key: playback.video_key,
          playback_position_seconds: playback.playback_position_seconds,
          duration_seconds: playback.duration_seconds,
          completed: progress >= 0.95,
          profile_id: activeProfile.id,
        };
        await backend.recordProgress(activeProfile.id, movie, playback);
        setHistory((items) => [
          entry,
          ...items.filter((item) => !(item.profile_id === activeProfile.id && item.id === movie.id)),
        ]);
      },

      showToast,
    };
  }, [favorites, reminders, profiles, activeId, chosen, history, account, catalog, profilePreferences, profilePreferencesAvailable, backend, persist, showToast]);

  if (status === "loading")
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner />
      </div>
    );
  if (status === "error")
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-xl">We couldn&apos;t load your data.</p>
        <p className="text-gray-400 max-w-md">{loadError}</p>
        <button
          className="btn nf-btn-red"
          onClick={() => {
            setStatus("loading");
            setAttempt((a) => a + 1);
          }}
        >
          Try again
        </button>
      </div>
    );

  return (
    <AppStateContext.Provider value={value}>
      {children}
      <Toast toast={toast} />
    </AppStateContext.Provider>
  );
}
