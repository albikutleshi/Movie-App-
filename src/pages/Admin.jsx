import { useCallback, useEffect, useState } from "react";
import { api, img } from "../api/tmdb";
import { adminApi } from "../services/adminApi";
import { authMode } from "../auth/authService";
import { formatDate } from "../lib/format";
import { useAppState } from "../state/useAppState";
import ErrorMessage from "../components/ErrorMessage";

// Everything here is enforced by the database. If someone opens this page without
// admin rights, every request is rejected by Postgres (RLS / admin RPCs).

const Stat = ({ label, value }) => (
  <div className="bg-[#1b1b1b] rounded-md p-5">
    <p className="text-3xl font-extrabold">{value ?? "–"}</p>
    <p className="text-sm text-gray-400">{label}</p>
  </div>
);

const Badge = ({ children, tone = "gray" }) => (
  <span className={`text-xs px-2 py-0.5 rounded ${tone === "red" ? "bg-[#e50914]" : tone === "green" ? "bg-green-700" : "bg-white/15"}`}>{children}</span>
);

function Overview() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let off = false;
    Promise.all([adminApi.stats(), adminApi.recentSignups()])
      .then(([s, r]) => !off && (setStats(s), setRecent(r)))
      .catch((e) => !off && setError(e.message));
    return () => {
      off = true;
    };
  }, []);

  if (error) return <ErrorMessage message={error} />;
  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Stat label="Registered users" value={stats?.total_users} />
        <Stat label="New in last 7 days" value={stats?.new_users_7d} />
        <Stat label="Admins" value={stats?.admins} />
        <Stat label="Suspended" value={stats?.suspended} />
        <Stat label="Profiles" value={stats?.total_profiles} />
        <Stat label="Saved to My List" value={stats?.total_favorites} />
        <Stat label="Reminders" value={stats?.total_reminders} />
        <Stat label="Watch events" value={stats?.watch_events} />
      </div>
      <div className="grid lg:grid-cols-2 gap-8">
        <section>
          <h2 className="text-xl font-bold mb-3">Recent registrations</h2>
          <ul className="divide-y divide-white/10 bg-[#1b1b1b] rounded-md">
            {recent.map((u) => (
              <li key={u.id} className="p-3 flex justify-between gap-3 text-sm">
                <span className="truncate">{u.display_name || "(no name)"} <span className="text-gray-400">{u.email}</span></span>
                <span className="text-gray-400 shrink-0">{formatDate(u.created_at.slice(0, 10))}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="text-xl font-bold mb-3">Most saved movies</h2>
          <ul className="divide-y divide-white/10 bg-[#1b1b1b] rounded-md">
            {(stats?.top_favorites ?? []).map((m) => (
              <li key={m.tmdb_id} className="p-3 flex justify-between text-sm">
                <span>{m.title}</span>
                <span className="text-gray-400">{m.saves} {m.saves === 1 ? "save" : "saves"}</span>
              </li>
            ))}
            {stats && stats.top_favorites.length === 0 && <li className="p-3 text-sm text-gray-400">Nothing saved yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}

function Users({ selfId }) {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const { showToast } = useAppState();

  useEffect(() => {
    let off = false;
    const t = setTimeout(() => {
      adminApi.users(search).then((u) => !off && (setUsers(u), setError(""))).catch((e) => !off && setError(e.message));
    }, 250);
    return () => {
      off = true;
      clearTimeout(t);
    };
  }, [search, tick]);

  const act = async (fn, okMsg, confirmMsg) => {
    if (!window.confirm(confirmMsg)) return;
    try {
      await fn();
      showToast(okMsg);
      setTick((n) => n + 1);
    } catch (e) {
      showToast(e.message);
    }
  };

  return (
    <>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by email or name"
        aria-label="Search users"
        className="input nf-input w-full max-w-md mb-4"
      />
      {error && <ErrorMessage message={error} />}
      <div className="overflow-x-auto bg-[#1b1b1b] rounded-md">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400">
            <tr><th className="p-3">User</th><th className="p-3">Joined</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {users.map((u) => {
              const self = u.id === selfId;
              return (
                <tr key={u.id}>
                  <td className="p-3">{u.display_name || "(no name)"}<br /><span className="text-gray-400">{u.email}</span></td>
                  <td className="p-3 whitespace-nowrap">{formatDate(u.created_at.slice(0, 10))}</td>
                  <td className="p-3 space-x-1">
                    <Badge tone={u.role === "admin" ? "red" : "gray"}>{u.role}</Badge>
                    {u.is_suspended && <Badge tone="red">suspended</Badge>}
                    {self && <Badge tone="green">you</Badge>}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap space-x-2">
                    <button
                      disabled={self}
                      className="btn btn-xs nf-btn-ghost"
                      onClick={() => {
                        const to = u.role === "admin" ? "user" : "admin";
                        act(() => adminApi.setRole(u.id, to), `${u.email} is now ${to}.`, `Change ${u.email} to "${to}"?`);
                      }}
                    >
                      {u.role === "admin" ? "Remove admin" : "Make admin"}
                    </button>
                    <button
                      disabled={self}
                      className="btn btn-xs nf-btn-ghost"
                      onClick={() =>
                        act(
                          () => adminApi.setSuspended(u.id, !u.is_suspended),
                          u.is_suspended ? "Account reactivated." : "Account suspended.",
                          u.is_suspended ? `Reactivate ${u.email}?` : `Suspend ${u.email}? They will lose access to their data until reactivated.`,
                        )
                      }
                    >
                      {u.is_suspended ? "Reactivate" : "Suspend"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {users.length === 0 && !error && <p className="p-4 text-gray-400">No users found.</p>}
      </div>
    </>
  );
}

function Movies() {
  const { showToast } = useAppState();
  const [overrides, setOverrides] = useState([]);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");

  const refresh = useCallback(() => adminApi.overrides().then(setOverrides).catch((e) => setError(e.message)), []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const search = async (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    try {
      setResults((await api.smartSearch(q.trim())).titles.results.slice(0, 8));
    } catch {
      setError("Search failed.");
    }
  };

  const set = async (movie, status) => {
    try {
      await adminApi.setOverride(movie, status);
      showToast(`${movie.title}: ${status}. Changes show for users on their next page load.`);
      refresh();
    } catch (e) {
      showToast(e.message);
    }
  };

  return (
    <>
      <p className="text-gray-400 mb-4 text-sm">
        Movie data comes from TMDB. Here you choose which titles are <strong>featured</strong> on the home banner or <strong>hidden</strong> from browsing and search.
      </p>
      {error && <ErrorMessage message={error} />}
      <form onSubmit={search} className="flex gap-2 mb-4 max-w-xl">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a movie to feature or hide" aria-label="Find a movie" className="input nf-input flex-1" />
        <button className="btn nf-btn-red">Search</button>
      </form>
      {results.length > 0 && (
        <ul className="grid sm:grid-cols-2 gap-3 mb-8">
          {results.map((m) => (
            <li key={m.id} className="flex gap-3 bg-[#1b1b1b] rounded-md p-2">
              <img src={img(m.poster_path, "w92")} alt="" className="w-12 h-[72px] object-cover rounded" />
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{m.title}</p>
                <div className="space-x-2 mt-1">
                  <button className="btn btn-xs nf-btn-red" onClick={() => set(m, "featured")}>Feature</button>
                  <button className="btn btn-xs nf-btn-ghost" onClick={() => set(m, "hidden")}>Hide</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <h2 className="text-xl font-bold mb-3">Current overrides</h2>
      <ul className="divide-y divide-white/10 bg-[#1b1b1b] rounded-md">
        {overrides.map((o) => (
          <li key={o.tmdb_id} className="p-3 flex items-center justify-between gap-3 text-sm">
            <span>{o.title} <Badge tone={o.status === "featured" ? "green" : "red"}>{o.status}</Badge></span>
            <button
              className="btn btn-xs nf-btn-ghost"
              onClick={async () => {
                try {
                  await adminApi.removeOverride(o.tmdb_id);
                  refresh();
                } catch (e) {
                  showToast(e.message);
                }
              }}
            >
              Remove
            </button>
          </li>
        ))}
        {overrides.length === 0 && <li className="p-3 text-gray-400 text-sm">No overrides yet.</li>}
      </ul>
    </>
  );
}

const Admin = ({ userId }) => {
  const [tab, setTab] = useState("overview");
  if (authMode !== "supabase")
    return (
      <main className="pt-28 px-4 sm:px-12 min-h-screen text-left">
        <h1 className="text-3xl font-bold mb-2">Admin dashboard</h1>
        <p className="text-gray-400">The admin area needs the Supabase backend. Add your Supabase credentials (see the README) and restart.</p>
      </main>
    );
  return (
    <main className="pt-28 px-4 sm:px-12 pb-16 min-h-screen text-left">
      <h1 className="text-3xl font-bold mb-4">Admin dashboard</h1>
      <div className="flex gap-2 mb-6">
        {[["overview", "Overview"], ["users", "Users"], ["movies", "Movies"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-full text-sm border ${tab === k ? "bg-[#e50914] border-[#e50914]" : "border-white/30 text-gray-300 hover:text-white"}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === "overview" && <Overview />}
      {tab === "users" && <Users selfId={userId} />}
      {tab === "movies" && <Movies />}
    </main>
  );
};

export default Admin;
