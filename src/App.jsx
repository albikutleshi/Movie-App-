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
import Profiles from "./pages/Profiles";
import Admin from "./pages/Admin";
import Navbar from "./components/Navbar";
import Spinner from "./components/Spinner";
import { logout, subscribe } from "./auth/authService";
import { navigate, useRoute } from "./lib/router";
import { AppStateProvider } from "./state/AppState";
import { useAppState } from "./state/useAppState";

const Centered = ({ children }) => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">{children}</div>
);

// Signed-in experience: suspension check, profile gate, protected routes.
function Shell({ user, onLogout }) {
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
    case "category":
      page = <Category categoryKey={id} />;
      break;
    case "search":
      page = <SearchResults query={route.query.get("q") ?? ""} />;
      break;
    case "list":
      page = <MyList />;
      break;
    case "coming-soon":
      page = <ComingSoon />;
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
    default:
      page = <Home />;
  }

  return (
    <div className="min-h-screen w-full">
      <Navbar route={route} user={user} onLogout={onLogout} />
      {page}
    </div>
  );
}

function App() {
  const [auth, setAuth] = useState({ loading: true, user: null, recovery: false });
  const [page, setPage] = useState("landing"); // landing | login | register | forgot
  const [prefill, setPrefill] = useState("");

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

  const handleLogout = async () => {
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

  if (auth.user)
    return (
      <AppStateProvider user={auth.user}>
        <Shell user={auth.user} onLogout={handleLogout} />
      </AppStateProvider>
    );

  if (page === "login")
    return <Login initialEmail={prefill} onHome={() => go("landing")} onRegister={() => go("register")} onForgot={() => go("forgot")} />;
  if (page === "register")
    return <Register initialEmail={prefill} onHome={() => go("landing")} onSignIn={() => go("login")} />;
  if (page === "forgot")
    return <ForgotPassword onHome={() => go("landing")} onSignIn={() => go("login")} />;

  return <Landing onHome={() => go("landing")} onSignIn={(e) => go("login", e)} onRegister={(e) => go("register", e)} />;
}

export default App;
