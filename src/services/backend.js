import { isSupabaseConfigured } from "../lib/supabase";
import { createLocalBackend } from "./localBackend";
import { createSupabaseBackend } from "./supabaseBackend";

// Picks the real Supabase backend when configured, otherwise the browser-only demo store.
export const createBackend = (user) => (isSupabaseConfigured ? createSupabaseBackend(user) : createLocalBackend(user));
