import { useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import MovieDetails from "./pages/MovieDetails";
import MyList from "./pages/MyList";
import Category from "./pages/Category";
import SearchResults from "./pages/SearchResults";
import ComingSoon from "./pages/ComingSoon";
import Profiles from "./pages/Profiles";
import Navbar from "./components/Navbar";
import { getSession, logout } from "./auth/demoAuth";
import { navigate, useRoute } from "./lib/router";
import { AppStateProvider } from "./state/AppState";
import { useAppState } from "./state/useAppState";

// Signed-in experience: profile gate + routes.
function Shell({ user, onLogout }) {
  const route = useRoute();
  const { chosen } = useAppState();
  const [name, id] = [route.parts[0] ?? "home", route.parts[1]];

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
  const [user, setUser] = useState(getSession);
  const [page, setPage] = useState("landing"); // landing | login | register
  const [prefill, setPrefill] = useState("");

  const go = (p, email = "") => {
    setPrefill(typeof email === "string" ? email : "");
    setPage(p);
    window.scrollTo(0, 0);
  };

  const handleLogout = () => {
    logout();
    sessionStorage.removeItem("movieflix_profile_chosen");
    setUser(null);
    navigate("/");
    go("landing");
  };

  if (user)
    return (
      <AppStateProvider user={user}>
        <Shell user={user} onLogout={handleLogout} />
      </AppStateProvider>
    );

  if (page === "login")
    return <Login initialEmail={prefill} onSuccess={setUser} onHome={() => go("landing")} onRegister={() => go("register")} />;
  if (page === "register")
    return <Register initialEmail={prefill} onSuccess={setUser} onHome={() => go("landing")} onSignIn={() => go("login")} />;

  return <Landing onHome={() => go("landing")} onSignIn={(e) => go("login", e)} onRegister={(e) => go("register", e)} />;
}

export default App;
