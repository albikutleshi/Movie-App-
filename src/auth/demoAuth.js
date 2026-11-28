// DEMO AUTHENTICATION ONLY.
// Accounts live in this browser's localStorage. There is no server, so this is
// NOT secure authentication: anyone with access to the browser can read or
// modify the data. Replace with a real provider (Firebase Auth, Supabase,
// Auth0 free tier...) before storing anything real.
const USERS_KEY = "demo_users";
const SESSION_KEY = "demo_session";

const readUsers = () => {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) ?? [];
  } catch {
    return [];
  }
};

const hash = async (text) => {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
};

export const getSession = () => {
  try {
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveSession = (user, remember) => {
  const value = JSON.stringify({ name: user.name, email: user.email });
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, value);
  return { name: user.name, email: user.email };
};

export const register = async ({ name, email, password }) => {
  const users = readUsers();
  const e = email.trim().toLowerCase();
  if (users.some((u) => u.email === e)) {
    throw new Error("An account with this email already exists.");
  }
  const user = { name: name.trim(), email: e, passwordHash: await hash(password + e) };
  localStorage.setItem(USERS_KEY, JSON.stringify([...users, user]));
  return saveSession(user, true);
};

export const login = async ({ email, password, remember }) => {
  const e = email.trim().toLowerCase();
  const user = readUsers().find((u) => u.email === e);
  if (!user || user.passwordHash !== (await hash(password + e))) {
    throw new Error("Incorrect email or password.");
  }
  return saveSession(user, remember);
};

export const logout = () => {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
};

export const emailExists = (email) =>
  readUsers().some((u) => u.email === email.trim().toLowerCase());
