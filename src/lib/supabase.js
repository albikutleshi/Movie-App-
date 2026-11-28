import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// When the credentials are missing, the app runs in DEMO mode (browser-only data).
export const isSupabaseConfigured = Boolean(url && anonKey && url.startsWith("https://"));

// "Remember me": persistent session (localStorage) vs. tab-only session (sessionStorage).
const REMEMBER_KEY = "movieflix_remember";
const storage = {
  getItem: (k) => sessionStorage.getItem(k) ?? localStorage.getItem(k),
  setItem: (k, v) => {
    const remember = localStorage.getItem(REMEMBER_KEY) !== "0";
    (remember ? localStorage : sessionStorage).setItem(k, v);
    (remember ? sessionStorage : localStorage).removeItem(k);
  },
  removeItem: (k) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  },
};

export const setRemember = (remember) => localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0");

// Only the public anon key is used here. Data access is protected by Row Level Security.
export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, storage } })
  : null;
