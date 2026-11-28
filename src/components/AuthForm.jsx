import { useState } from "react";
import { authMode } from "../auth/authService";

export const Field = ({ label, error, children }) => (
  <div className="mb-4 text-left">
    <label className="block text-sm text-gray-300 mb-1">{label}</label>
    {children}
    {error && <p role="alert" className="text-sm text-[#ff6b6b] mt-1">{error}</p>}
  </div>
);

export const PasswordInput = ({ value, onChange, placeholder, autoComplete, invalid }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={invalid}
        className={`input nf-input w-full pr-16 ${invalid ? "!border-[#ff6b6b]" : ""}`}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-300 hover:text-white"
      >
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
};

export const AuthCard = ({ title, children }) => (
  <div className="flex-1 flex items-center justify-center px-4 pb-16">
    <div className="w-full max-w-md bg-black/75 backdrop-blur-sm rounded-md px-8 sm:px-14 py-12 pw-rise">
      <h1 className="text-3xl font-bold mb-6 text-left">{title}</h1>
      {children}
    </div>
  </div>
);

export const DemoNote = () => (
  <p className="text-xs text-gray-400 mt-6 text-left">
    {authMode === "demo"
      ? "Demo mode: accounts are stored only in this browser and are not secure. No payment needed, ever."
      : "Your account is protected by Supabase Auth. No payment needed, ever."}
  </p>
);
