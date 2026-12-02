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
    profilePreferences: `${ns}movieflix_profile_preferences`,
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
        profilePreferences: read(K.profilePreferences, {}),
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
    async saveProfilePreferences(profileId, favoriteGenres) {
      const preferences = read(K.profilePreferences, {});
      preferences[profileId] = { favoriteGenres, setupCompleted: true };
      write(K.profilePreferences, preferences);
    },
    async recordProgress(profileId, movie, playback) {
      const duration = Math.max(0, Number(playback.duration_seconds) || 0);
      const position = Math.max(0, Math.min(duration, Number(playback.playback_position_seconds) || 0));
      const progress = duration > 0 ? position / duration : 0;
      const history = read(K.history, []).filter(
        (item) => !(item.profile_id === profileId && item.id === movie.id),
      );
      write(K.history, [
        {
          id: movie.id,
          title: movie.title,
          poster_path: movie.poster_path,
          backdrop_path: movie.backdrop_path,
          progress,
          video_provider: playback.video_provider,
          video_key: playback.video_key,
          playback_position_seconds: position,
          duration_seconds: duration,
          completed: progress >= 0.95,
          profile_id: profileId,
        },
        ...history,
      ]);
    },
  };
}
