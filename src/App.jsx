import { useEffect, useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Home from "./pages/Home";
import MovieDetails from "./pages/MovieDetails";
import MyList from "./pages/MyList";
import Category from "./pages/Category";
import SearchResults from "./pages/SearchResults";
import ComingSoon from "./pages/ComingSoon";
import Series from "./pages/Series";
import Person from "./pages/Person";
import NotFound from "./pages/NotFound";
import Profiles from "./pages/Profiles";
import Admin from "./pages/Admin";
import Navbar from "./components/Navbar";
import Spinner from "./components/Spinner";
import { logout, subscribe } from "./auth/authService";
import { navigate, useRoute } from "./lib/router";
import { AppStateProvider } from "./state/AppState";
import { useAppState } from "./state/useAppState";

// A guest is NOT an account: no Supabase session, no rows, nothing server-side.
const GUEST_USER = { id: "guest", name: "Guest", email: "", isGuest: true };
const GUEST_KEY = "movieflix_guest";

const Centered = ({ children }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">{children}</div>
);

// Signed-in experience: suspension check, profile gate, protected routes.
function Shell({ user, onLogout, onSignUp }) {
  const route = useRoute();
  const { chosen, account, isAdmin } = useAppState();
  const [name, id] = [route.parts[0] ?? "home", route.parts[1]];

  if (account.is_suspended)
    return (
      <Centered>
        <h1 className="text-3xl font-bold">Account suspended</h1>
        <p className="text-gray-400 max-w-md">Your account has been suspended by an administrator.</p>
        <button className="btn nf-btn-red" onClick={onLogout}>Sign out</button>
      </Centered>
    );

  if (!chosen || name === "profiles") return <Profiles />;

  let page;
  switch (name) {
    case "movie":
      page = <MovieDetails key={id} movieId={id} />;
      break;
    case "tv":
      page = <MovieDetails key={`tv-${id}`} movieId={id} mediaType="tv" />;
      break;
    case "category":
      page = <Category categoryKey={id} />;
      break;
    case "search":
      page = <SearchResults query={route.query.get("q") ?? ""} />;
      break;
    case "list":
      page = <MyList isGuest={user.isGuest} />;
      break;
    case "coming-soon":
      page = <ComingSoon />;
      break;
    case "person":
      page = <Person key={id} personId={id} />;
      break;
    case "series":
      page = <Series />;
      break;
    case "admin":
      // UI guard only; the database independently rejects non-admins.
      page = isAdmin ? (
        <Admin userId={user.id} />
      ) : (
        <Centered>
          <h1 className="text-3xl font-bold">403 – Not authorized</h1>
          <p className="text-gray-400">You need administrator access to view this page.</p>
          <button className="btn nf-btn-red" onClick={() => navigate("/")}>Back to Home</button>
        </Centered>
      );
      break;
    case "home":
      page = <Home />;
      break;
    default:
      page = <NotFound />;
  }

  return (
    <div className="min-h-screen w-full">
      <Navbar route={route} user={user} onLogout={onLogout} onSignUp={onSignUp} />
      {page}
    </div>
  );
}

function App() {
  const [auth, setAuth] = useState({ loading: true, user: null, recovery: false });
  // Expired/invalid email links may use a hash or query string. Show them on sign-in.
  const [notice] = useState(() => {
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const queryParams = new URLSearchParams(window.location.search);
    return (hashParams.get("error_description") ?? queryParams?.get("error_description") ?? "")
      .replace(/\+/g, " ");
  });
  const [page, setPage] = useState(() => {
    if (notice) return "login";
    if (window.location.pathname === "/login") return "login";
    if (window.location.pathname === "/register") return "register";
    if (window.location.pathname === "/forgot-password") return "forgot";
    return "landing";
  }); // landing | login | register | forgot
  const [prefill, setPrefill] = useState("");
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_KEY) === "1");

  useEffect(() => {
    if (notice) history.replaceState(null, "", window.location.pathname);
  }, [notice]);

  useEffect(
    () =>
      subscribe(({ user, event }) =>
        setAuth((a) => ({
          loading: false,
          user,
          recovery: event === "PASSWORD_RECOVERY" ? true : user ? a.recovery : false,
        })),
      ),
    [],
  );

  const go = (p, email = "") => {
    setPrefill(typeof email === "string" ? email : "");
    setPage(p);
    window.scrollTo(0, 0);
  };

  const enterGuest = () => {
    localStorage.setItem(GUEST_KEY, "1");
    sessionStorage.removeItem("movieflix_profile_chosen");
    setGuest(true);
    navigate("/");
  };

  const leaveGuest = (next = "landing") => {
    localStorage.removeItem(GUEST_KEY);
    sessionStorage.removeItem("movieflix_profile_chosen");
    setGuest(false);
    navigate("/");
    go(next);
  };

  const handleLogout = async () => {
    if (!auth.user) return leaveGuest();
    sessionStorage.removeItem("movieflix_profile_chosen");
    await logout();
    navigate("/");
    go("landing");
  };

  if (auth.loading)
    return (
      <Centered>
        <Spinner />
      </Centered>
    );

  if (auth.user && auth.recovery)
    return <ResetPassword onDone={() => setAuth((a) => ({ ...a, recovery: false }))} />;

  // A real signed-in user always wins over guest mode.
  const current = auth.user ?? (guest ? GUEST_USER : null);
  if (current)
    return (
      <AppStateProvider key={current.id} user={current}>
        <Shell user={current} onLogout={handleLogout} onSignUp={() => leaveGuest("register")} />
      </AppStateProvider>
    );

  if (page === "login")
    return <Login notice={notice} initialEmail={prefill} onHome={() => go("landing")} onRegister={() => go("register")} onForgot={() => go("forgot")} onGuest={enterGuest} />;
  if (page === "register")
    return <Register initialEmail={prefill} onHome={() => go("landing")} onSignIn={() => go("login")} />;
  if (page === "forgot")
    return <ForgotPassword onHome={() => go("landing")} onSignIn={() => go("login")} />;

  return <Landing onHome={() => go("landing")} onSignIn={(e) => go("login", e)} onRegister={(e) => go("register", e)} />;
}

export default App;
