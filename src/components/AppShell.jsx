import React from 'react';

export default function AppShell({ role, signedInAt, onSignOut, pages, view, onNavigate, children }) {
  return (
    <>
      <header className="hapag-topbar">
        <div className="frame header">
          <div className="brand">
            <span className="mark" aria-hidden="true">H</span>
            <span>Hapag<small>Carinderia counter</small></span>
          </div>
          <div className="hapag-account">
            <span className="hapag-role">{role}</span>
            {role !== 'Admin' && signedInAt && (
              <small>Signed in at {new Date(signedInAt).toLocaleString()}</small>
            )}
            <button type="button" onClick={onSignOut}>Sign out</button>
          </div>
        </div>
      </header>
      <div className={role === 'Customer' ? 'hapag-layout customer' : 'hapag-layout'}>
        {role !== 'Customer' && (
          <aside className="hapag-sidebar">
            <nav aria-label="Main navigation">
              {pages.map(page => (
                <button key={page} type="button"
                  aria-current={page === view ? 'page' : undefined}
                  onClick={() => onNavigate(page)}>
                  {page}
                </button>
              ))}
            </nav>
          </aside>
        )}
        <main className="hapag-content">{children}</main>
      </div>
    </>
  );
}
