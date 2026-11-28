import { useState } from "react";
import LandingNav from "../components/LandingNav";
import PosterWall from "../components/PosterWall";
import { AuthCard, DemoNote, Field, PasswordInput } from "../components/AuthForm";
import { login } from "../auth/demoAuth";

const Login = ({ initialEmail = "", onSuccess, onHome, onRegister }) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Please enter a valid email address.";
    if (password.length < 6) errs.password = "Your password must contain at least 6 characters.";
    setErrors(errs);
    setInfo("");
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      onSuccess(await login({ email, password, remember }));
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
          {errors.form && (
            <div role="alert" className="mb-4 rounded bg-[#e87c03] text-white text-sm p-3 text-left">
              {errors.form}{" "}
              <button type="button" className="underline" onClick={onRegister}>Create an account.</button>
            </div>
          )}
          {info && <div className="mb-4 rounded bg-white/10 text-sm p-3 text-left">{info}</div>}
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
              onClick={() => setInfo("Password reset isn't available in this demo. Create a new account with a different email, or clear this site's data in your browser.")}
            >
              Forgot password?
            </button>
          </div>
        </form>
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
