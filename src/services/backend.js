import { isSupabaseConfigured } from "../lib/supabase";
import { createLocalBackend } from "./localBackend";
import { createSupabaseBackend } from "./supabaseBackend";

// Guests always use browser storage and never touch Supabase (no session, no RLS bypass).
// Signed-in users use Supabase when configured, otherwise the browser-only demo store.
export const createBackend = (user) =>
  user.isGuest || !isSupabaseConfigured ? createLocalBackend(user) : createSupabaseBackend(user);
