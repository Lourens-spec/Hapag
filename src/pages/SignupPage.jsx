import React, { useState } from "react";
import PasswordField from '../components/PasswordField.jsx';
import { createAccount } from "../supabase/supabase-auth.js";

export default function SignupPage({ onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");

    const strongPassword =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{12,}$/;
    if (!strongPassword.test(password)) {
      setError(
        "Use at least 12 characters, including uppercase, lowercase, a number, and a symbol.",
      );
      return;
    }

    setBusy(true);
    try {
      await createAccount(email.trim(), password);
      onBack(
        email.trim(),
        "Check your email for a confirmation link if prompted. Then sign in to Hapag as a Customer.",
      );
    } catch (error) {
      setError(
        error instanceof TypeError
          ? "Could not reach Supabase. Check your connection."
          : error.message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="sign-in-form" onSubmit={submit}>
      <div className="sign-in-brand">Hapag</div>
      <h1>Create account</h1>
      <label>
        Email
        <input
          type="email"
          autoComplete="username"
          value={email}
          required
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      <label>
        Password
        <PasswordField autoComplete="new-password" value={password}
          onChange={event => setPassword(event.target.value)} />
      </label>
      <p className="muted">
        Use 12 or more characters with uppercase, lowercase, a number, and a
        symbol.
      </p>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <button className="primary wide" type="submit" disabled={busy}>
        {busy ? "Please wait…" : "Create account"}
      </button>
      <button
        className="sign-in-home"
        type="button"
        disabled={busy}
        onClick={() => onBack()}
      >
        Back to sign in
      </button>
    </form>
  );
}
