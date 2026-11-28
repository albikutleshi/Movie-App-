// Demo-mode data store (browser localStorage). Same interface as supabaseBackend.
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

// Guests get their own namespace so guest data never mixes with demo-account data.
export function createLocalBackend(user) {
  const ns = user.isGuest ? "guest_" : "";
  const K = {
    favorites: `${ns}favorites`,
    profiles: `${ns}movieflix_profiles`,
    reminders: `${ns}movieflix_reminders`,
    active: `${ns}movieflix_active_profile`,
    history: `${ns}movieflix_watch_history`,
  };
  return {
    async load() {
      let profiles = read(K.profiles, []);
      if (!profiles.length) {
        profiles = [{ id: crypto.randomUUID(), name: user.isGuest ? "Guest" : user.name?.split(" ")[0]?.slice(0, 16) || "Me", avatar: 0 }];
        write(K.profiles, profiles);
      }
      return {
        favorites: read(K.favorites, []),
        reminders: read(K.reminders, []),
        profiles,
        activeProfileId: localStorage.getItem(K.active),
        history: read(K.history, []),
        account: { role: "user", is_suspended: false },
        catalog: { hidden: [], featured: [] },
      };
    },
    async addFavorite(movie) {
      write(K.favorites, [...read(K.favorites, []).filter((f) => f.id !== movie.id), movie]);
    },
    async removeFavorite(id) {
      write(K.favorites, read(K.favorites, []).filter((f) => f.id !== id));
    },
    async addReminder(r) {
      write(K.reminders, [...read(K.reminders, []).filter((x) => x.id !== r.id), r]);
    },
    async removeReminder(id) {
      write(K.reminders, read(K.reminders, []).filter((x) => x.id !== id));
    },
    async addProfile(p) {
      write(K.profiles, [...read(K.profiles, []), p]);
    },
    async updateProfile(id, patch) {
      write(K.profiles, read(K.profiles, []).map((p) => (p.id === id ? { ...p, ...patch } : p)));
    },
    async removeProfile(id) {
      write(K.profiles, read(K.profiles, []).filter((p) => p.id !== id));
    },
    async setActiveProfile(id) {
      localStorage.setItem(K.active, id);
    },
    async recordProgress() {
      /* Watch history is only recorded by the future player (and only with the real backend). */
    },
  };
}
