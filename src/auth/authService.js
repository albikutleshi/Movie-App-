// One auth API for the whole app. Uses Supabase Auth when configured,
// otherwise the browser-only demo implementation (NOT secure).
import { isSupabaseConfigured, setRemember, supabase } from "../lib/supabase";
import * as demo from "./demoAuth";

export const authMode = isSupabaseConfigured ? "supabase" : "demo";

const toUser = (u) =>
  u ? { id: u.id, email: u.email, name: u.user_metadata?.name || (u.email ?? "").split("@")[0] } : null;

// Demo-mode change notifications (Supabase has its own).
const listeners = new Set();
const emit = (event, user) => listeners.forEach((l) => l({ user, event }));

// cb({ user, event }) fires with the current session and on every change.
export function subscribe(cb) {
  if (supabase) {
    const { data } = supabase.auth.onAuthStateChange((event, session) => cb({ user: toUser(session?.user), event }));
    return () => data.subscription.unsubscribe();
  }
  const s = demo.getSession();
  cb({ user: s ? { id: s.email, ...s } : null, event: "INITIAL_SESSION" });
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const friendly = (error) => {
  const m = (error.message || "").toLowerCase();
  const code = error.code || "";
  if (m.includes("failed to fetch") || m.includes("networkerror")) return "Can't reach the server. Check your internet connection and try again.";
  if (code === "over_email_send_rate_limit" || m.includes("email rate limit"))
    return "Too many emails were requested. Please wait a few minutes before trying again.";
  if (code === "over_request_rate_limit" || code === "over_sms_send_rate_limit" || error.status === 429 || m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Please wait a moment and try again.";
  if (code === "email_not_confirmed" || m.includes("not confirmed")) return "Please confirm your email address first. Check your inbox.";
  if (code === "invalid_credentials" || m.includes("invalid login")) return "Incorrect email or password.";
  if (code === "user_already_exists" || m.includes("already registered")) return "An account with this email already exists.";
  if (code === "weak_password" || (m.includes("password") && (m.includes("characters") || m.includes("weak")))) return "That password is too weak. Use at least 8 characters.";
  if (code === "same_password" || m.includes("same password")) return "Choose a password different from your current one.";
  if (code === "signup_disabled") return "Sign-ups are currently disabled.";
  return error.message || "Something went wrong. Please try again.";
};

export async function register({ name, email, password }) {
  if (!supabase) {
    const u = await demo.register({ name, email, password });
    emit("SIGNED_IN", { id: u.email, ...u });
    return { needsConfirmation: false };
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { name: name.trim() },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw new Error(friendly(error));
  // Supabase returns an obfuscated user with no identities when the email is already taken.
  if (data.user && data.user.identities?.length === 0) throw new Error("An account with this email already exists.");
  return { needsConfirmation: !data.session };
}

export async function login({ email, password, remember }) {
  if (!supabase) {
    const u = await demo.login({ email, password, remember });
    emit("SIGNED_IN", { id: u.email, ...u });
    return;
  }
  setRemember(remember);
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(friendly(error));
}

export async function logout() {
  if (!supabase) {
    demo.logout();
    emit("SIGNED_OUT", null);
    return;
  }
  await supabase.auth.signOut();
}

export async function requestPasswordReset(email) {
  if (!supabase) throw new Error("Password reset needs the Supabase backend. It isn't available in demo mode.");
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin });
  if (error && (error.status === 429 || error.code?.startsWith("over_"))) throw new Error(friendly(error));
  // Deliberately no error for unknown emails: never reveal which emails have accounts.
}

export async function updatePassword(password) {
  if (!supabase) throw new Error("Not available in demo mode.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(friendly(error));
}
