// Admin operations. Authorization is enforced by the database (RLS + admin RPCs that
// call is_admin()). Hiding the admin UI from non-admins is only a convenience.
import { supabase } from "../lib/supabase";

const unwrap = ({ data, error }) => {
  if (error) throw new Error(error.code === "42501" ? "You are not authorized to do that." : error.message);
  return data;
};

// Keep user-typed text from altering the PostgREST filter syntax.
const safe = (s) => s.replace(/[,()%*\\"]/g, " ").trim().slice(0, 60);

const COLS = "id,email,display_name,role,is_suspended,created_at";

export const adminApi = {
  stats: async () => unwrap(await supabase.rpc("admin_stats")),
  recentSignups: async (limit = 8) =>
    unwrap(await supabase.from("accounts").select(COLS).order("created_at", { ascending: false }).limit(limit)),
  users: async (search = "") => {
    let q = supabase.from("accounts").select(COLS).order("created_at", { ascending: false }).limit(100);
    const s = safe(search);
    if (s) q = q.or(`email.ilike.%${s}%,display_name.ilike.%${s}%`);
    return unwrap(await q);
  },
  setRole: async (id, role) => unwrap(await supabase.rpc("admin_set_role", { target: id, new_role: role })),
  setSuspended: async (id, suspended) => unwrap(await supabase.rpc("admin_set_suspended", { target: id, suspended })),

  overrides: async () =>
    unwrap(await supabase.from("catalog_overrides").select("tmdb_id,title,status,updated_at").order("updated_at", { ascending: false })),
  setOverride: async (movie, status) =>
    unwrap(
      await supabase
        .from("catalog_overrides")
        .upsert({ tmdb_id: movie.id, title: String(movie.title).slice(0, 300), status }, { onConflict: "tmdb_id" }),
    ),
  removeOverride: async (tmdbId) => unwrap(await supabase.from("catalog_overrides").delete().eq("tmdb_id", tmdbId)),
};
