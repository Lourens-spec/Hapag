import React, { useState } from "react";
import ForgotPasswordPage from './ForgotPasswordPage.jsx';
import PasswordField from '../components/PasswordField.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import SignupPage from "./SignupPage.jsx";
import { signInWithSupabase } from "../supabase/supabase-auth.js";

import { loginEmail, rememberUsername } from '../supabase/login-username.js';

export default function LoginPage({ onSignIn, signOutMessage, loginNotice, onHome }) {
  const [creating, setCreating] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function openSignup() {
    setPassword("");
    setError("");
    setMessage("");
    setCreating(true);
  }

  function backToSignIn(newEmail = email, notice = "") {
    setEmail(newEmail);
    setMessage(notice);
    setCreating(false);
    setRecovering(false);
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const address = loginEmail(email);
      const account = await signInWithSupabase(address, password);
      if (email.includes('@')) rememberUsername(account.role, address);
      onSignIn(account);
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

  if (recovering) {
    return (
      <main className="login-page">
        <ForgotPasswordPage initialEmail={email.includes('@') ? email : ''} onBack={backToSignIn} />
      </main>
    );
  }

  if (creating) {
    return (
      <AuthLayout>
        <SignupPage onBack={backToSignIn} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <form className="sign-in-form" onSubmit={submit}>
        <div className="sign-in-brand">Hapag</div>
        <h1>Sign in</h1>
        {loginNotice && <p className="notice">{loginNotice}</p>}
        {signOutMessage && <p className='notice' role='status'>{signOutMessage}</p>}
        <label>
          Username or email
          <input
            type="text"
            autoComplete="username" autoCapitalize="none" spellCheck={false}
            value={email}
            required
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Password
          <PasswordField autoComplete="current-password" value={password}
            onChange={event => setPassword(event.target.value)} />
        </label>
        <button type="button" className="forgot-password-link" disabled={busy} onClick={() => {
          setPassword('');
          setError('');
          setRecovering(true);
        }}>
          Forgot password?
        </button>
        {message && (
          <p className="notice" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        <button className="primary wide" type="submit" disabled={busy}>
          {busy ? "Please wait…" : "Sign in"}
        </button>
        <button
          className="wide"
          type="button"
          disabled={busy}
          onClick={openSignup}
        >
          Create an account
        </button>
        <button className="sign-in-home" type="button" disabled={busy} onClick={onHome}>Back to home</button>
      </form>
    </AuthLayout>
  );
}
