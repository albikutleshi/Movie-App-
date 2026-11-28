import { useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Browse from "./pages/Browse";
import { getSession, logout } from "./auth/demoAuth";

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
    setUser(null);
    go("landing");
  };

  if (user) return <Browse user={user} onLogout={handleLogout} />;

  if (page === "login")
    return <Login initialEmail={prefill} onSuccess={setUser} onHome={() => go("landing")} onRegister={() => go("register")} />;
  if (page === "register")
    return <Register initialEmail={prefill} onSuccess={setUser} onHome={() => go("landing")} onSignIn={() => go("login")} />;

  return <Landing onHome={() => go("landing")} onSignIn={(e) => go("login", e)} onRegister={(e) => go("register", e)} />;
}

export default App;
