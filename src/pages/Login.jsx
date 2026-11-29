import { useState } from "react";
import LandingNav from "../components/LandingNav";
import PosterWall from "../components/PosterWall";
import { AuthCard, DemoNote, Field, PasswordInput } from "../components/AuthForm";
import { login } from "../auth/authService";

const Login = ({ notice = "", initialEmail = "", onHome, onRegister, onForgot, onGuest }) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Please enter a valid email address.";
    if (password.length < 6) errs.password = "Your password must contain at least 6 characters.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await login({ email, password, remember });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PosterWall>
      <LandingNav onHome={onHome} showSignIn={false} />
      <AuthCard title="Sign In">
        <form onSubmit={submit} noValidate>
          {notice && !errors.form && (
            <div role="alert" className="mb-4 rounded bg-[#e87c03] text-white text-sm p-3 text-left">
              {notice} Please request a new link or sign in.
            </div>
          )}
          {errors.form && (
            <div role="alert" className="mb-4 rounded bg-[#e87c03] text-white text-sm p-3 text-left">
              {errors.form}{" "}
              <button type="button" className="underline" onClick={onRegister}>Create an account.</button>
            </div>
          )}
          <Field label="Email address" error={errors.email}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={!!errors.email}
              className={`input nf-input w-full ${errors.email ? "!border-[#ff6b6b]" : ""}`}
            />
          </Field>
          <Field label="Password" error={errors.password}>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" invalid={!!errors.password} />
          </Field>
          <button type="submit" disabled={loading} className="btn nf-btn-red w-full mt-2 text-base">
            {loading ? <span className="loading loading-spinner loading-sm" /> : "Sign In"}
          </button>
          <div className="flex items-center justify-between mt-4 text-sm text-gray-400">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="checkbox checkbox-sm" />
              Remember me
            </label>
            <button
              type="button"
              className="hover:underline"
              onClick={onForgot}
            >
              Forgot password?
            </button>
          </div>
        </form>
        <div className="flex items-center gap-3 mt-6 text-gray-500 text-xs">
          <span className="flex-1 h-px bg-white/15" />OR<span className="flex-1 h-px bg-white/15" />
        </div>
        <button type="button" onClick={onGuest} className="btn nf-btn-ghost w-full mt-4 text-base">
          Continue as Guest
        </button>
        <p className="text-xs text-gray-400 mt-2 text-left">
          No account or email needed. Guest data (like My List) is saved only in this browser and is not synced across devices.
        </p>
        <p className="mt-8 text-gray-400 text-left">
          New to Movieflix?{" "}
          <button onClick={onRegister} className="text-white hover:underline">Sign up now.</button>
        </p>
        <DemoNote />
      </AuthCard>
    </PosterWall>
  );
};

export default Login;
