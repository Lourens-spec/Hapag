import React, { useState } from 'react';
import PasswordField from '../components/PasswordField.jsx';
import { resetPassword } from '../supabase/supabase-auth.js';

export default function ResetPasswordPage({ token, expired, onBack }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{12,}$/.test(password)) {
      setError('Use 12 or more characters with uppercase, lowercase, a number, and a symbol.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(token, password);
      setPassword('');
      setDone(true);
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <form className="panel login-card" onSubmit={submit}>
        <h1>Reset password</h1>
        {expired ? <p role="alert">This link is invalid or expired. Request a new password reset email.</p> :
          done ? <p role="status">Your password has been updated.</p> : <>
            <label>New password
              <PasswordField autoComplete="new-password" value={password}
                onChange={event => setPassword(event.target.value)} />
            </label>
            {error && <p className="notice" role="alert">{error}</p>}
            <button className="primary wide" disabled={busy} type="submit">Save new password</button>
          </>}
        <button className="wide" disabled={busy} type="button" onClick={onBack}>Back to sign in</button>
      </form>
    </main>
  );
}
