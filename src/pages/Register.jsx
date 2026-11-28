import { useState } from "react";
import LandingNav from "../components/LandingNav";
import PosterWall from "../components/PosterWall";
import { AuthCard, DemoNote, Field, PasswordInput } from "../components/AuthForm";
import { register } from "../auth/authService";

const Register = ({ initialEmail = "", onHome, onSignIn }) => {
  const [form, setForm] = useState({ name: "", email: initialEmail, password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Please enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Please enter a valid email address.";
    if (form.password.length < 8) errs.password = "Use at least 8 characters.";
    if (form.confirm !== form.password) errs.confirm = "Passwords do not match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const res = await register(form);
      if (res.needsConfirmation) setSent(true);
    } catch (err) {
      setErrors({ email: err.message });
    } finally {
      setLoading(false);
    }
  };

  const cls = (k) => `input nf-input w-full ${errors[k] ? "!border-[#ff6b6b]" : ""}`;

  return (
    <PosterWall>
      <LandingNav onHome={onHome} onSignIn={onSignIn} onRegister={() => {}} showSignIn={false} />
      <AuthCard title={sent ? "Check your email" : "Create your free account"}>
        {sent ? (
          <div className="text-left">
            <p className="text-gray-200 mb-4">
              We sent a confirmation link to <strong>{form.email}</strong>. Open it to activate your account, then sign in.
            </p>
            <button onClick={onSignIn} className="btn nf-btn-red w-full">Go to Sign In</button>
          </div>
        ) : (<>
        <form onSubmit={submit} noValidate>
          <Field label="Full name" error={errors.name}>
            <input value={form.name} onChange={set("name")} autoComplete="name" placeholder="Jane Doe" className={cls("name")} />
          </Field>
          <Field label="Email address" error={errors.email}>
            <input type="email" value={form.email} onChange={set("email")} autoComplete="email" placeholder="you@example.com" className={cls("email")} />
          </Field>
          <Field label="Password" error={errors.password}>
            <PasswordInput value={form.password} onChange={set("password")} placeholder="Password" autoComplete="new-password" invalid={!!errors.password} />
          </Field>
          <Field label="Confirm password" error={errors.confirm}>
            <PasswordInput value={form.confirm} onChange={set("confirm")} placeholder="Confirm password" autoComplete="new-password" invalid={!!errors.confirm} />
          </Field>
          <button type="submit" disabled={loading} className="btn nf-btn-red w-full mt-2 text-base">
            {loading ? <span className="loading loading-spinner loading-sm" /> : "Create Free Account"}
          </button>
        </form>
        <p className="mt-8 text-gray-400 text-left">
          Already have an account?{" "}
          <button onClick={onSignIn} className="text-white hover:underline">Sign in.</button>
        </p>
        <DemoNote />
        </>)}
      </AuthCard>
    </PosterWall>
  );
};

export default Register;
