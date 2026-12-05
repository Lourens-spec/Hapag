import React, { useState } from 'react';

export default function PasswordField({ value, onChange, autoComplete }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
  <span className="password-field">
    <input
      type={showPassword ? "text" : "password"}
      autoComplete={autoComplete}
      value={value}
      required
      onChange={onChange}
    />
    <button
      className="password-toggle"
      type="button"
      aria-label={showPassword ? "Hide password" : "Show password"}
      onClick={() => setShowPassword(!showPassword)}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.5" />
        {showPassword && <path d="M3 3l18 18" />}
      </svg>
    </button>
  </span>
  );
}
