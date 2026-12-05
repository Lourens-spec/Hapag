import React, { useState } from 'react';
import { sendPasswordReset } from '../supabase/supabase-auth.js';

export default function ForgotPasswordPage({ initialEmail, onBack }) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (error) {
      setError(error instanceof TypeError ? 'Could not reach Supabase. Check your connection.' : error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel login-card" onSubmit={submit}>
      <h1>Forgot password?</h1>
      {sent ? (
        <p className="notice" role="status">
          If an account uses that email, you’ll get a reset link. Open it on the computer running Hapag.
        </p>
      ) : (
        <>
          <label>Account email
            <input type="email" autoComplete="email" value={email} required disabled={busy}
              onChange={event => setEmail(event.target.value)} />
          </label>
          {error && <p className="notice" role="alert">{error}</p>}
          <button type="submit" className="primary wide" disabled={busy}>
            {busy ? 'Sending…' : 'Send reset link'}
          </button>
        </>
      )}
      <button type="button" className="wide" disabled={busy} onClick={() => onBack(email)}>
        Back to sign in
      </button>
    </form>
  );
}
