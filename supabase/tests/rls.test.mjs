// Verifies the migration + Row Level Security in an in-memory Postgres (PGlite).
// Supabase's auth layer is stubbed (auth.users, auth.uid(), roles).
// Run:  npm install --no-save @electric-sql/pglite && node supabase/tests/rls.test.mjs
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

const db = new PGlite();
let passed = 0, failed = 0;

const U = {
  a: "00000000-0000-0000-0000-00000000000a",
  b: "00000000-0000-0000-0000-00000000000b",
  admin: "00000000-0000-0000-0000-0000000000ad",
};

await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}', created_at timestamptz default now());
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);
await db.exec(readFileSync(new URL("../migrations/20261128000000_init.sql", import.meta.url), "utf8"));
await db.exec(readFileSync(new URL("../migrations/20261130000000_watch_video_resume.sql", import.meta.url), "utf8"));
await db.exec(readFileSync(new URL("../migrations/20261201000000_profile_recommendation_preferences.sql", import.meta.url), "utf8"));

// Run SQL as a signed-in user (or anon) with RLS enforced.
async function as(uid, sql, params) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${uid ? "authenticated" : "anon"};`);
  try { return await db.query(sql, params); } finally { await db.exec("reset role"); }
}
const ok = async (name, fn) => { try { await fn(); passed++; console.log("PASS", name); } catch (e) { failed++; console.log("FAIL", name, "->", e.message); } };
const rejects = async (name, fn) => ok(name, async () => { try { await fn(); } catch { return; } throw new Error("expected an error but it succeeded"); });
const eq = (a, b, m) => { if (a !== b) throw new Error(`${m}: expected ${b}, got ${a}`); };

for (const [k, id] of Object.entries(U))
  await db.query("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [id, `${k}@example.com`, JSON.stringify({ name: `User ${k}` })]);
await db.query("update public.accounts set role='admin' where id=$1", [U.admin]); // what the README's first-admin step does

const fav = (tmdb, title = "Movie") => ["insert into public.favorites (account_id, tmdb_id, title) values ($1,$2,$3)", [U.a, tmdb, title]];

await ok("signup trigger creates account, profile and preferences", async () => {
  const r = await db.query("select (select count(*) from accounts)::int a, (select count(*) from profiles)::int p, (select count(*) from preferences where active_profile_id is not null)::int f");
  eq(r.rows[0].a, 3, "accounts"); eq(r.rows[0].p, 3, "profiles"); eq(r.rows[0].f, 3, "prefs");
});
await ok("new users are never admins", async () => eq((await as(U.a, "select role from accounts")).rows[0].role, "user", "role"));

await ok("user can add and read own favorite", async () => {
  await as(U.a, ...fav(101, "Alpha"));
  eq((await as(U.a, "select * from favorites")).rows.length, 1, "own rows");
});
await ok("another user cannot see it", async () => eq((await as(U.b, "select * from favorites")).rows.length, 0, "leak"));
await rejects("user cannot insert a favorite for someone else", () => as(U.b, ...fav(102)));
await ok("user cannot update/delete someone else's favorite (0 rows)", async () => {
  eq((await as(U.b, "update favorites set title='x' where tmdb_id=101")).affectedRows, 0, "update");
  eq((await as(U.b, "delete from favorites where tmdb_id=101")).affectedRows, 0, "delete");
});
await rejects("anonymous cannot read accounts", () => as(null, "select * from accounts"));
await rejects("anonymous cannot read favorites", () => as(null, "select * from favorites"));
await ok("user only sees own account row", async () => eq((await as(U.a, "select * from accounts")).rows.length, 1, "accounts"));
await rejects("user cannot promote themselves to admin", () => as(U.a, "update accounts set role='admin' where id=$1", [U.a]));
await rejects("user cannot un-suspend / edit is_suspended", () => as(U.a, "update accounts set is_suspended=false where id=$1", [U.a]));
await ok("user can edit own display_name", async () => {
  eq((await as(U.a, "update accounts set display_name='Alpha' where id=$1", [U.a])).affectedRows, 1, "rows");
});
await rejects("non-admin cannot call admin_stats", () => as(U.a, "select admin_stats()"));
await rejects("non-admin cannot call admin_set_role", () => as(U.a, "select admin_set_role($1,'admin')", [U.b]));
await rejects("non-admin cannot call admin_set_suspended", () => as(U.a, "select admin_set_suspended($1,true)", [U.b]));

await ok("admin can read stats", async () => {
  const s = (await as(U.admin, "select admin_stats() s")).rows[0].s;
  eq(s.total_users, 3, "total_users"); eq(s.total_favorites, 1, "favorites");
});
await ok("admin can list all accounts", async () => eq((await as(U.admin, "select * from accounts")).rows.length, 3, "rows"));
await ok("admin cannot read other users' favorites (privacy)", async () => eq((await as(U.admin, "select * from favorites")).rows.length, 0, "rows"));
await rejects("admin cannot change own role", () => as(U.admin, "select admin_set_role($1,'user')", [U.admin]));
await rejects("admin cannot suspend self", () => as(U.admin, "select admin_set_suspended($1,true)", [U.admin]));
await rejects("admin cannot set an invalid role", () => as(U.admin, "select admin_set_role($1,'root')", [U.b]));

await ok("catalog: any user reads, non-admin cannot write", async () => {
  await as(U.admin, "insert into catalog_overrides (tmdb_id,title,status) values (500,'Hidden One','hidden')");
  eq((await as(U.a, "select * from catalog_overrides")).rows.length, 1, "read");
});
await rejects("non-admin cannot insert catalog override", () => as(U.a, "insert into catalog_overrides (tmdb_id,title,status) values (501,'X','featured')"));
await rejects("invalid catalog status rejected", () => as(U.admin, "insert into catalog_overrides (tmdb_id,title,status) values (502,'X','weird')"));

await ok("max 5 profiles per account", async () => {
  for (let i = 0; i < 4; i++) await as(U.a, "insert into profiles (account_id,name) values ($1,$2)", [U.a, `P${i}`]);
  let blocked = false;
  try { await as(U.a, "insert into profiles (account_id,name) values ($1,'Six')", [U.a]); } catch { blocked = true; }
  if (!blocked) throw new Error("6th profile was allowed");
});
await ok("cannot delete the last profile, can delete others", async () => {
  eq((await as(U.b, "delete from profiles")).affectedRows, 0, "last profile survived");
  eq((await as(U.a, "delete from profiles where name='P0'")).affectedRows, 1, "extra profile");
});
await rejects("profile name length enforced", () => as(U.a, "insert into profiles (account_id,name) values ($1,'this name is far too long')", [U.a]));

await ok("genre preferences are private to each profile", async () => {
  const profiles = (await as(U.a, "select id from profiles order by created_at limit 1")).rows;
  const primaryProfile = profiles[0].id;
  const secondProfile = "10000000-0000-0000-0000-00000000000a";
  await as(U.a, "insert into profiles (id,account_id,name) values ($1,$2,'Cinema')", [secondProfile, U.a]);
  await as(U.a, "insert into profile_preferences (profile_id,favorite_genres,setup_completed) values ($1,array[28,35],true)", [primaryProfile]);
  await as(U.a, "insert into profile_preferences (profile_id,favorite_genres,setup_completed) values ($1,array[27],true)", [secondProfile]);
  const own = (await as(U.a, "select favorite_genres from profile_preferences where profile_id=$1", [primaryProfile])).rows[0];
  const other = (await as(U.a, "select favorite_genres from profile_preferences where profile_id=$1", [secondProfile])).rows[0];
  eq(own.favorite_genres.join(","), "28,35", "first profile genres");
  eq(other.favorite_genres.join(","), "27", "second profile genres");
  eq((await as(U.b, "select * from profile_preferences")).rows.length, 0, "other account isolation");
  await as(U.a, `insert into profile_preferences (profile_id,favorite_genres,setup_completed)
    values ($1,array[35],true)
    on conflict (profile_id) do update set favorite_genres=excluded.favorite_genres`, [primaryProfile]);
  const updated = (await as(U.a, "select favorite_genres from profile_preferences where profile_id=$1", [primaryProfile])).rows[0];
  eq(updated.favorite_genres.join(","), "35", "profile preference upsert");
  await as(U.a, "delete from profiles where id=$1", [secondProfile]);
  eq((await as(U.a, "select * from profile_preferences where profile_id=$1", [secondProfile])).rows.length, 0, "profile deletion cascade");
});
await ok("skipping genre setup persists completion with no genres", async () => {
  const profileId = (await as(U.b, "select id from profiles limit 1")).rows[0].id;
  await as(U.b, "insert into profile_preferences (profile_id,favorite_genres,setup_completed) values ($1,'{}',true)", [profileId]);
  const row = (await as(U.b, "select favorite_genres,setup_completed from profile_preferences where profile_id=$1", [profileId])).rows[0];
  eq(row.favorite_genres.length, 0, "empty preferences");
  eq(row.setup_completed, true, "setup completion");
});
await rejects("genre preferences cannot target another account's profile", async () => {
  const aProfile = (await as(U.a, "select id from profiles limit 1")).rows[0].id;
  await as(U.b, "insert into profile_preferences (profile_id,favorite_genres,setup_completed) values ($1,array[28],true)", [aProfile]);
});
await rejects("genre preferences reject unsupported TMDB genre ids", async () => {
  const profileId = (await as(U.b, "select id from profiles limit 1")).rows[0].id;
  await as(U.b, "insert into profile_preferences (profile_id,favorite_genres,setup_completed) values ($1,array[999],true)", [profileId]);
});

await ok("watch history + continue_watching view", async () => {
  const pid = (await as(U.a, "select id from profiles limit 1")).rows[0].id;
  await as(U.a, `insert into watch_history
    (account_id,profile_id,tmdb_id,title,progress,video_provider,video_key,playback_position_seconds,duration_seconds)
    values
    ($1,$2,1,'In progress',0.4,'youtube','abcdefghijk',40,100),
    ($1,$2,2,'Done',1,'youtube','lmnopqrstuv',100,100),
    ($1,$2,3,'No approved source',0.4,null,null,0,0)`, [U.a, pid]);
  const r = await as(U.a, "select title from continue_watching");
  eq(r.rows.length, 1, "rows"); eq(r.rows[0].title, "In progress", "title");
  const resume = (await as(U.a, "select video_key,playback_position_seconds,duration_seconds from continue_watching where tmdb_id=1")).rows[0];
  eq(resume.video_key, "abcdefghijk", "approved source"); eq(resume.playback_position_seconds, 40, "resume position"); eq(resume.duration_seconds, 100, "duration");
  eq((await as(U.b, "select * from continue_watching")).rows.length, 0, "other user's view");
});
await rejects("watch history rejects non-YouTube sources", async () => {
  const pid = (await as(U.a, "select id from profiles limit 1")).rows[0].id;
  await as(U.a, "insert into watch_history (account_id,profile_id,tmdb_id,title,video_provider,video_key) values ($1,$2,8,'Bad source','vimeo','abcdefghijk')", [U.a, pid]);
});
await rejects("cannot attach history to another user's profile", async () => {
  const bProfile = (await as(U.b, "select id from profiles limit 1")).rows[0].id;
  await as(U.a, "insert into watch_history (account_id,profile_id,tmdb_id,title) values ($1,$2,9,'Sneaky')", [U.a, bProfile]);
});
await rejects("cannot set active profile to someone else's profile", async () => {
  const bProfile = (await as(U.b, "select id from profiles limit 1")).rows[0].id;
  await as(U.a, "update preferences set active_profile_id=$2 where account_id=$1", [U.a, bProfile]);
});
await rejects("progress outside 0..1 rejected", async () => {
  const pid = (await as(U.a, "select id from profiles limit 1")).rows[0].id;
  await as(U.a, "insert into watch_history (account_id,profile_id,tmdb_id,title,progress) values ($1,$2,7,'Bad',1.5)", [U.a, pid]);
});
await rejects("empty title rejected", () => as(U.a, ...fav(300, "")));
await rejects("bad release_date format rejected", () => as(U.a, "insert into reminders (account_id,tmdb_id,title,release_date) values ($1,5,'R','tomorrow')", [U.a]));
await ok("reminders work for owner and are private", async () => {
  await as(U.a, "insert into reminders (account_id,tmdb_id,title,release_date) values ($1,5,'R','2027-01-01')", [U.a]);
  eq((await as(U.b, "select * from reminders")).rows.length, 0, "leak");
});

await ok("suspended user loses access to their data", async () => {
  await as(U.admin, "select admin_set_suspended($1,true)", [U.a]);
  eq((await as(U.a, "select * from favorites")).rows.length, 0, "read");
  let blocked = false;
  try { await as(U.a, ...fav(777)); } catch { blocked = true; }
  if (!blocked) throw new Error("suspended user could write");
  await as(U.admin, "select admin_set_suspended($1,false)", [U.a]);
  eq((await as(U.a, "select * from favorites")).rows.length, 1, "restored");
});
await ok("admin can promote another user", async () => {
  await as(U.admin, "select admin_set_role($1,'admin')", [U.b]);
  eq((await as(U.b, "select admin_stats() s")).rows[0].s.total_users, 3, "now admin");
});
await ok("deleting an auth user cascades all their data", async () => {
  await db.query("delete from auth.users where id=$1", [U.a]);
  const r = await db.query("select (select count(*) from favorites where account_id=$1)::int f, (select count(*) from profiles where account_id=$1)::int p", [U.a]);
  eq(r.rows[0].f + r.rows[0].p, 0, "orphans");
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
