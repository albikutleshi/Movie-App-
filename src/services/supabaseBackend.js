// Real per-user data in Supabase. Every query is also protected server-side by
// Row Level Security (see supabase/migrations), so these calls can only ever
// touch the signed-in user's own rows.
import { supabase } from "../lib/supabase";

const check = ({ error }) => {
  if (error) throw new Error(error.message);
};

const clip = (s, n) => (s == null || s === "" ? null : String(s).slice(0, n));
const dateOrNull = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d ?? "") ? d : null);
const rating = (v) => (typeof v === "number" && v >= 0 ? Math.min(10, Math.round(v * 10) / 10) : null);

const favFromRow = (r) => ({
  id: r.tmdb_id,
  title: r.title,
  poster_path: r.poster_path,
  backdrop_path: r.backdrop_path,
  release_date: r.release_date ?? "",
  overview: r.overview ?? "",
  vote_average: r.vote_average == null ? 0 : Number(r.vote_average),
});

export function createSupabaseBackend(user) {
  const uid = user.id;
  return {
    async load() {
      const [account, favs, rems, profs, prefs, profilePrefs, hist, catalog] = await Promise.all([
        supabase.from("accounts").select("role,is_suspended").eq("id", uid).single(),
        supabase.from("favorites").select("*").order("created_at"),
        supabase.from("reminders").select("*").order("created_at"),
        supabase.from("profiles").select("id,name,avatar").order("created_at"),
        supabase.from("preferences").select("active_profile_id").maybeSingle(),
        supabase.from("profile_preferences").select("profile_id,favorite_genres,setup_completed"),
        supabase.from("continue_watching").select("*").limit(60),
        supabase.from("catalog_overrides").select("tmdb_id,status,updated_at").order("updated_at", { ascending: false }),
      ]);
      const profilePreferencesUnavailable =
        profilePrefs.error?.code === "PGRST205" &&
        /public\.profile_preferences/i.test(profilePrefs.error.message ?? "");
      [account, favs, rems, profs, prefs, hist, catalog].forEach(check);
      if (profilePrefs.error && !profilePreferencesUnavailable) check(profilePrefs);
      return {
        account: account.data,
        favorites: favs.data.map(favFromRow),
        reminders: rems.data.map((r) => ({ id: r.tmdb_id, title: r.title, poster_path: r.poster_path, release_date: r.release_date ?? "" })),
        profiles: profs.data,
        activeProfileId: prefs.data?.active_profile_id ?? null,
        profilePreferencesAvailable: !profilePreferencesUnavailable,
        profilePreferences: Object.fromEntries(
          (profilePrefs.data ?? []).map((row) => [
            row.profile_id,
            { favoriteGenres: row.favorite_genres, setupCompleted: row.setup_completed },
          ]),
        ),
        history: hist.data.map((h) => ({
          id: h.tmdb_id,
          title: h.title,
          poster_path: h.poster_path,
          backdrop_path: h.backdrop_path,
          progress: h.progress,
          video_provider: h.video_provider,
          video_key: h.video_key,
          playback_position_seconds: h.playback_position_seconds,
          duration_seconds: h.duration_seconds,
          completed: h.completed,
          profile_id: h.profile_id,
        })),
        catalog: {
          hidden: catalog.data.filter((c) => c.status === "hidden").map((c) => c.tmdb_id),
          featured: catalog.data.filter((c) => c.status === "featured").map((c) => c.tmdb_id),
        },
      };
    },

    async addFavorite(m) {
      check(
        await supabase.from("favorites").upsert(
          {
            account_id: uid,
            tmdb_id: m.id,
            title: clip(m.title, 300) ?? "Untitled",
            poster_path: clip(m.poster_path, 200),
            backdrop_path: clip(m.backdrop_path, 200),
            release_date: dateOrNull(m.release_date),
            overview: clip(m.overview, 5000),
            vote_average: rating(m.vote_average),
          },
          { onConflict: "account_id,tmdb_id" },
        ),
      );
    },
    async removeFavorite(id) {
      check(await supabase.from("favorites").delete().eq("account_id", uid).eq("tmdb_id", id));
    },

    async addReminder(r) {
      check(
        await supabase.from("reminders").upsert(
          {
            account_id: uid,
            tmdb_id: r.id,
            title: clip(r.title, 300) ?? "Untitled",
            poster_path: clip(r.poster_path, 200),
            release_date: dateOrNull(r.release_date),
          },
          { onConflict: "account_id,tmdb_id" },
        ),
      );
    },
    async removeReminder(id) {
      check(await supabase.from("reminders").delete().eq("account_id", uid).eq("tmdb_id", id));
    },

    async addProfile(p) {
      check(await supabase.from("profiles").insert({ id: p.id, account_id: uid, name: p.name.trim().slice(0, 16), avatar: p.avatar }));
    },
    async updateProfile(id, patch) {
      const row = {};
      if (patch.name !== undefined) row.name = patch.name.trim().slice(0, 16);
      if (patch.avatar !== undefined) row.avatar = patch.avatar;
      check(await supabase.from("profiles").update(row).eq("id", id));
    },
    async removeProfile(id) {
      check(await supabase.from("profiles").delete().eq("id", id));
    },
    async setActiveProfile(id) {
      check(await supabase.from("preferences").upsert({ account_id: uid, active_profile_id: id }, { onConflict: "account_id" }));
    },

    async saveProfilePreferences(profileId, favoriteGenres) {
      check(
        await supabase.from("profile_preferences").upsert(
          { profile_id: profileId, favorite_genres: favoriteGenres, setup_completed: true },
          { onConflict: "profile_id" },
        ),
      );
    },

    async recordProgress(profileId, movie, playback) {
      const duration = Math.max(0, Number(playback.duration_seconds) || 0);
      const position = Math.max(0, Math.min(duration, Number(playback.playback_position_seconds) || 0));
      const progress = duration > 0 ? position / duration : 0;
      check(
        await supabase.from("watch_history").upsert(
          {
            account_id: uid,
            profile_id: profileId,
            tmdb_id: movie.id,
            title: clip(movie.title, 300) ?? "Untitled",
            poster_path: clip(movie.poster_path, 200),
            backdrop_path: clip(movie.backdrop_path, 200),
            progress,
            video_provider: playback.video_provider,
            video_key: playback.video_key,
            playback_position_seconds: position,
            duration_seconds: duration,
            completed: progress >= 0.95,
            last_watched_at: new Date().toISOString(),
          },
          { onConflict: "profile_id,tmdb_id" },
        ),
      );
    },
  };
}
