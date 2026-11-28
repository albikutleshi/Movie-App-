// Demo-mode data store (browser localStorage). Same interface as supabaseBackend.
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

export function createLocalBackend(user) {
  return {
    async load() {
      let profiles = read("movieflix_profiles", []);
      if (!profiles.length) {
        profiles = [{ id: crypto.randomUUID(), name: user.name?.split(" ")[0]?.slice(0, 16) || "Me", avatar: 0 }];
        write("movieflix_profiles", profiles);
      }
      return {
        favorites: read("favorites", []),
        reminders: read("movieflix_reminders", []),
        profiles,
        activeProfileId: localStorage.getItem("movieflix_active_profile"),
        history: read("movieflix_watch_history", []),
        account: { role: "user", is_suspended: false },
        catalog: { hidden: [], featured: [] },
      };
    },
    async addFavorite(movie) {
      write("favorites", [...read("favorites", []).filter((f) => f.id !== movie.id), movie]);
    },
    async removeFavorite(id) {
      write("favorites", read("favorites", []).filter((f) => f.id !== id));
    },
    async addReminder(r) {
      write("movieflix_reminders", [...read("movieflix_reminders", []).filter((x) => x.id !== r.id), r]);
    },
    async removeReminder(id) {
      write("movieflix_reminders", read("movieflix_reminders", []).filter((x) => x.id !== id));
    },
    async addProfile(p) {
      write("movieflix_profiles", [...read("movieflix_profiles", []), p]);
    },
    async updateProfile(id, patch) {
      write("movieflix_profiles", read("movieflix_profiles", []).map((p) => (p.id === id ? { ...p, ...patch } : p)));
    },
    async removeProfile(id) {
      write("movieflix_profiles", read("movieflix_profiles", []).filter((p) => p.id !== id));
    },
    async setActiveProfile(id) {
      localStorage.setItem("movieflix_active_profile", id);
    },
    async recordProgress() {
      /* Watch history is only recorded by the future player (and only with the real backend). */
    },
  };
}
