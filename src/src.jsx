import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CounterApp from './CounterApp.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import { signOutOfSupabase } from './supabase/supabase-auth.js';
import { readSession, saveSession } from './supabase/tab-session.js';
import './style.css';
import './theme.css';


const callback = new URLSearchParams(window.location.hash.slice(1));
const recoveryToken = callback.get('type') === 'recovery' ? callback.get('access_token') : null;
const expiredLink = callback.get('error_code') === 'otp_expired';

if (callback.has('access_token') || callback.has('error_code')) {
  window.history.replaceState(null, '', window.location.href.split('#')[0]);
}

function App() {
  const [showReset, setShowReset] = useState(Boolean(recoveryToken || expiredLink));
  const [account, setAccount] = useState(readSession);
  const [signOutMessage, setSignOutMessage] = useState('');
  const [showLogin, setShowLogin] = useState(false);
  const [loginNotice, setLoginNotice] = useState('');

  useEffect(() => {
    if (!account) return;
    const timer = setTimeout(() => {
      saveSession(null);
      setAccount(null);
    }, Math.max(0, account.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [account]);

  function changeAccount(nextAccount) {
    saveSession(nextAccount);
    setAccount(nextAccount);
  }

  async function signOut() {
    const token = account.token;
    const time = new Date().toLocaleString();
    setShowLogin(true);
    setLoginNotice('');
    changeAccount(null);
    setSignOutMessage('Signed out at ' + time + '.');
    try {
      await signOutOfSupabase(token);
    } catch {
      setSignOutMessage('Signed out at ' + time + '. Supabase could not record this sign-out.');
    }
  }

  if (showReset) {
    return <ResetPasswordPage token={recoveryToken} expired={expiredLink} onBack={() => { setShowReset(false); setShowLogin(true); }} />;
  }

  if (!account) {
    if (showLogin) {
      return <LoginPage onSignIn={changeAccount} signOutMessage={signOutMessage}
        loginNotice={loginNotice} onHome={() => {
          setShowLogin(false);
          setLoginNotice('');
          setSignOutMessage('');
        }} />;
    }
    return <HomePage onSignIn={() => setShowLogin(true)} onOpenMenu={() => {
      setLoginNotice('Sign in to view today’s menu.');
      setShowLogin(true);
    }} />;
  }

  return <CounterApp role={account.role} token={account.token} signedInAt={account.signedInAt} onSignOut={signOut} />;
}

createRoot(document.getElementById('root')).render(<App />);
