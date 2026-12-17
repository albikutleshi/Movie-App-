// LIVE permission test against your real Supabase project, using only the public
// publishable key (exactly what the browser has). It never uses a service key.
//
// Needs TWO confirmed test accounts (sign up in the app, click the email link), and
// optionally a third that you promoted to admin with the SQL in the README:
//   TEST_A_EMAIL / TEST_A_PASSWORD   regular user A
//   TEST_B_EMAIL / TEST_B_PASSWORD   regular user B
//   TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD   (optional) admin
// Run:  TEST_A_EMAIL=... TEST_A_PASSWORD=... TEST_B_EMAIL=... TEST_B_PASSWORD=... node supabase/tests/live.test.mjs
// It only creates/deletes its own rows (tmdb_id 999000001+) and cleans up afterwards.
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

const env = { ...Object.fromEntries(fs.readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])), ...process.env };
const mk = () => createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
let pass = 0, fail = 0;
const ok = async (n, fn) => { try { await fn(); pass++; console.log("PASS", n); } catch (e) { fail++; console.log("FAIL", n, "->", e.message); } };
const must = ({ data, error }, what) => { if (error) throw new Error(`${what}: ${error.message}`); return data; };
const denied = ({ data, error }, what) => { if (!error && (data == null || (Array.isArray(data) && data.length === 0))) return; if (!error) throw new Error(`${what}: unexpectedly allowed`); };
const login = async (p) => {
  const email = env[`TEST_${p}_EMAIL`], password = env[`TEST_${p}_PASSWORD`];
  if (!email || !password) return null;
  const c = mk();
  must(await c.auth.signInWithPassword({ email, password }), `sign in ${p}`);
  const { data } = await c.auth.getUser();
  return { c, id: data.user.id };
};

const A = await login("A"), B = await login("B"), ADM = await login("ADMIN");
if (!A || !B) { console.log("Set TEST_A_* and TEST_B_* (see header). Nothing to test."); process.exit(2); }
const ID = 999000001;
const fav = (id, extra = {}) => ({ account_id: id, tmdb_id: ID, title: "RLS live test", ...extra });

await ok("A can create own account-linked data (signup trigger ran)", async () => {
  const acc = must(await A.c.from("accounts").select("id,role").single(), "accounts");
  if (acc.role !== "user") throw new Error("expected role user");
  if (must(await A.c.from("profiles").select("id"), "profiles").length < 1) throw new Error("no default profile");
  must(await A.c.from("preferences").select("account_id").single(), "preferences");
});
await ok("A can add + read own favorite", async () => {
  must(await A.c.from("favorites").upsert(fav(A.id)), "insert");
  if (must(await A.c.from("favorites").select("*").eq("tmdb_id", ID), "select").length !== 1) throw new Error("not visible to owner");
});
await ok("B cannot read A's favorite", async () => { if (must(await B.c.from("favorites").select("*").eq("tmdb_id", ID), "select").length !== 0) throw new Error("LEAK"); });
await ok("B cannot insert a favorite as A", async () => { const r = await B.c.from("favorites").insert(fav(A.id, { tmdb_id: ID + 1 })); if (!r.error) throw new Error("allowed"); });
await ok("B cannot update/delete A's favorite", async () => {
  await B.c.from("favorites").update({ title: "hacked" }).eq("account_id", A.id).eq("tmdb_id", ID);
  await B.c.from("favorites").delete().eq("account_id", A.id).eq("tmdb_id", ID);
  const t = must(await A.c.from("favorites").select("title").eq("tmdb_id", ID), "recheck");
  if (t.length !== 1 || t[0].title !== "RLS live test") throw new Error("A's row was changed/deleted");
});
await ok("B sees only own account row", async () => { const r = must(await B.c.from("accounts").select("id"), "accounts"); if (r.length !== 1 || r[0].id !== B.id) throw new Error("sees " + r.length); });
await ok("A cannot make themselves admin", async () => { const r = await A.c.from("accounts").update({ role: "admin" }).eq("id", A.id); if (!r.error) { const a = must(await A.c.from("accounts").select("role").single(), "recheck"); if (a.role === "admin") throw new Error("ESCALATED"); } });
await ok("A cannot clear is_suspended / edit protected columns", async () => { const r = await A.c.from("accounts").update({ is_suspended: false }).eq("id", A.id); if (!r.error) throw new Error("column update allowed"); });
await ok("non-admin cannot call admin_stats / admin_set_role", async () => {
  if (!(await A.c.rpc("admin_stats")).error) throw new Error("admin_stats allowed");
  if (!(await A.c.rpc("admin_set_role", { target: B.id, new_role: "admin" })).error) throw new Error("admin_set_role allowed");
});
await ok("non-admin cannot write catalog overrides", async () => { const r = await A.c.from("catalog_overrides").insert({ tmdb_id: ID, title: "x", status: "hidden" }); if (!r.error) throw new Error("allowed"); });
await ok("reminders are private", async () => {
  must(await A.c.from("reminders").upsert({ account_id: A.id, tmdb_id: ID, title: "R", release_date: "2027-01-01" }), "insert");
  if (must(await B.c.from("reminders").select("*").eq("tmdb_id", ID), "select").length !== 0) throw new Error("LEAK");
});
await ok("watch history cannot target another user's profile", async () => {
  const bp = must(await B.c.from("profiles").select("id").limit(1), "bp")[0].id;
  if (!(await A.c.from("watch_history").insert({ account_id: A.id, profile_id: bp, tmdb_id: ID, title: "x" })).error) throw new Error("allowed");
});
await ok("own watch history + continue_watching works", async () => {
  const ap = must(await A.c.from("profiles").select("id").limit(1), "ap")[0].id;
  must(await A.c.from("watch_history").upsert({ account_id: A.id, profile_id: ap, tmdb_id: ID, title: "T", progress: 0.4 }, { onConflict: "profile_id,tmdb_id" }), "insert");
  if (must(await A.c.from("continue_watching").select("*").eq("tmdb_id", ID), "view").length !== 1) throw new Error("not in view");
  if (must(await B.c.from("continue_watching").select("*").eq("tmdb_id", ID), "view B").length !== 0) throw new Error("LEAK via view");
});
await ok("cannot delete the last profile", async () => {
  const mine = must(await A.c.from("profiles").select("id"), "profiles");
  if (mine.length === 1) { await A.c.from("profiles").delete().eq("id", mine[0].id); if (must(await A.c.from("profiles").select("id"), "recheck").length !== 1) throw new Error("last profile deleted"); }
});

if (ADM) {
  await ok("admin: admin_stats works", async () => { const s = must(await ADM.c.rpc("admin_stats"), "stats"); if (typeof s.total_users !== "number") throw new Error("bad shape"); });
  await ok("admin: can list all accounts", async () => { if (must(await ADM.c.from("accounts").select("id"), "accounts").length < 2) throw new Error("expected >=2"); });
  await ok("admin: cannot read users' favorites", async () => { if (must(await ADM.c.from("favorites").select("*").eq("tmdb_id", ID), "fav").length !== 0) throw new Error("admin can read private data"); });
  await ok("admin: cannot change own role", async () => { if (!(await ADM.c.rpc("admin_set_role", { target: ADM.id, new_role: "user" })).error) throw new Error("allowed"); });
  await ok("admin: can write catalog override", async () => {
    must(await ADM.c.from("catalog_overrides").upsert({ tmdb_id: ID, title: "live test", status: "hidden" }), "upsert");
    must(await ADM.c.from("catalog_overrides").delete().eq("tmdb_id", ID), "delete");
  });
} else console.log("SKIP admin tests (set TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD)");

// cleanup
await A.c.from("favorites").delete().eq("tmdb_id", ID);
await A.c.from("reminders").delete().eq("tmdb_id", ID);
await A.c.from("watch_history").delete().eq("tmdb_id", ID);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
