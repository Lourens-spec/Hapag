import React, { useEffect, useState } from 'react';
import { loadUsers, saveUserRole } from '../supabase/hapag-data.js';

export default function UserRolesPage({ token }) {
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadUsers(token).then(setUsers)
      .catch(error => setMessage(error.message))
      .finally(() => setBusy(false));
  }, [token]);

  async function changeRole(event, user) {
    event.preventDefault();
    const role = new FormData(event.currentTarget).get('role');
    if (role === user.role || !window.confirm('Change this account to ' + role + '?')) return;

    setBusy(true);
    setMessage('');
    try {
      await saveUserRole(token, user.user_id, role);
      setUsers(current => current.map(row => row.user_id === user.user_id ? { ...row, role } : row));
      setMessage('Role saved. Ask the user to sign out and sign in again.');
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel list">
      {message && <p className="notice" role="status">{message}</p>}
      {busy && <p role="status">Please wait…</p>}
      {users.map(user => (
        <div className="row" key={user.user_id}>
          <div>
            <strong>{user.email || user.user_id}</strong>
            <div className="muted">{user.role}{user.is_self ? ' (you)' : ''}</div>
          </div>
          {user.role !== 'admin' && !user.is_self && (
            <form className="form-buttons" onSubmit={event => changeRole(event, user)}>
              <select name="role" aria-label={'Role for ' + (user.email || user.user_id)}
                defaultValue={user.role} disabled={busy}>
                <option value="customer">Customer</option>
                <option value="staff">Staff</option>
              </select>
              <button type="submit" disabled={busy}>Save role</button>
            </form>
          )}
        </div>
      ))}
    </section>
  );
}
