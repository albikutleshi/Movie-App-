import { useState } from "react";
import LandingNav from "../components/LandingNav";
import PosterWall from "../components/PosterWall";
import { AuthCard, Field, PasswordInput } from "../components/AuthForm";
import { updatePassword } from "../auth/authService";

// Shown after the user opens the reset link from their email (Supabase signs them in temporarily).
const ResetPassword = ({ onDone }) => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (password.length < 8) errs.password = "Use at least 8 characters.";
    if (confirm !== password) errs.confirm = "Passwords do not match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      await updatePassword(password);
      onDone();
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PosterWall>
      <LandingNav showSignIn={false} />
      <AuthCard title="Choose a new password">
        <form onSubmit={submit} noValidate>
          {errors.form && <div role="alert" className="mb-4 rounded bg-[#e87c03] text-sm p-3 text-left">{errors.form}</div>}
          <Field label="New password" error={errors.password}>
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" autoComplete="new-password" invalid={!!errors.password} />
          </Field>
          <Field label="Confirm new password" error={errors.confirm}>
            <PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" autoComplete="new-password" invalid={!!errors.confirm} />
          </Field>
          <button type="submit" disabled={loading} className="btn nf-btn-red w-full mt-2">
            {loading ? <span className="loading loading-spinner loading-sm" /> : "Update password"}
          </button>
        </form>
      </AuthCard>
    </PosterWall>
  );
};

export default ResetPassword;
