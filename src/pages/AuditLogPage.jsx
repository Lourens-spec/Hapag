import React, { useEffect, useState } from 'react';
import { loadAudit } from '../supabase/hapag-data.js';

const actionLabels = {
  login: 'Signed in',
  logout: 'Signed out',
  'menu.insert': 'Added dish',
  'menu.update': 'Edited dish or stock',
  'menu.delete': 'Deleted dish',
  'security.failed_login': 'Failed sign-in',
  'security.lockout': 'Account locked',
};

export default function AuditLogPage({ token }) {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const rows = await loadAudit(token);
        if (active) {
          setEvents(rows);
          setError('');
        }
      } catch (error) {
        if (active) setError(error.message);
      }
    }

    refresh();
    const timer = setInterval(refresh, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token]);

  if (error) return <p className="notice" role="alert">{error}</p>;
  if (!events) return <p role="status">Loading activity…</p>;
  if (!events.length) return <p className="muted">No activity recorded yet.</p>;

  const recentAlerts = events.filter(
    (event) =>
      event.action.startsWith('security.') &&
      Date.now() - new Date(event.happened_at).getTime() < 15 * 60 * 1000
  );

  return (
    <>
      {recentAlerts.length > 0 && (
        <p className="notice" role="alert">
          Security alert: {recentAlerts.length} suspicious event(s) in the last 15 minutes.
        </p>
      )}
      <div className="panel audit-panel" role="region" aria-label="Audit log entries" tabIndex={0}>
        <table className="audit-table">
          <thead><tr><th>When</th><th>Who</th><th>What</th><th>Dish</th></tr></thead>
          <tbody>
            {events.map((event, index) => (
              <tr key={event.happened_at + '-' + index}>
                <td>{new Date(event.happened_at).toLocaleString()}</td>
                <td>{event.actor}</td>
                <td>{actionLabels[event.action] ?? event.action}</td>
                <td>{event.item ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
