import { useState } from "react";
import LandingNav from "../components/LandingNav";
import PosterWall from "../components/PosterWall";
import { AuthCard, Field } from "../components/AuthForm";
import { requestPasswordReset } from "../auth/authService";

const ForgotPassword = ({ onHome, onSignIn }) => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PosterWall>
      <LandingNav onHome={onHome} showSignIn={false} />
      <AuthCard title="Reset your password">
        {sent ? (
          <div className="text-left">
            <p className="text-gray-200 mb-4">
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a link to reset the password. Check your inbox (and spam folder).
            </p>
            <button onClick={onSignIn} className="btn nf-btn-red w-full">Back to Sign In</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="text-gray-400 text-sm text-left mb-4">Enter your email and we&apos;ll send you a reset link.</p>
            <Field label="Email address" error={error}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                className={`input nf-input w-full ${error ? "!border-[#ff6b6b]" : ""}`}
              />
            </Field>
            <button type="submit" disabled={loading} className="btn nf-btn-red w-full mt-2">
              {loading ? <span className="loading loading-spinner loading-sm" /> : "Send reset link"}
            </button>
            <button type="button" onClick={onSignIn} className="mt-6 text-sm text-gray-400 hover:text-white hover:underline block">
              Back to Sign In
            </button>
          </form>
        )}
      </AuthCard>
    </PosterWall>
  );
};

export default ForgotPassword;
