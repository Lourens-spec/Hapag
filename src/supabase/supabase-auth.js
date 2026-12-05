import { supabaseUrl, publishableKey, useLoginLockout } from './supabase-config.js';

export async function signInWithSupabase(email, password) {
  if (!supabaseUrl || !publishableKey) {
    throw new Error('Add your Supabase project URL and publishable key to supabase-config.js.');
  }

  const url = supabaseUrl.replace(/\/$/, '');
  const loginPath = useLoginLockout
    ? '/functions/v1/hapag-login'
    : '/auth/v1/token?grant_type=password';
  const login = await fetch(url + loginPath, {
    method: 'POST',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!login.ok) {
    if (login.status === 429) throw new Error('Too many attempts. Wait a moment and try again.');
    const error = await login.json().catch(() => ({}));
    const code = error.error_code || error.code;
    if (code === 'account_locked') {
      throw new Error('This account is locked for 15 minutes after too many failed attempts.');
    }
    if (code === 'email_not_confirmed') {
      throw new Error('Confirm your email first. Open the confirmation email from Supabase.');
    }
    if (code === 'user_banned') {
      throw new Error('This account is disabled. Ask the Hapag owner for help.');
    }
    if (code === 'email_provider_disabled' || code === 'provider_disabled') {
      throw new Error('Email sign-in is disabled. Ask the Hapag owner to check Supabase Authentication.');
    }
    if (code === 'invalid_credentials') {
      throw new Error('Incorrect username, email, or password. Please try again.');
    }
    throw new Error('Supabase could not sign you in. Try again or ask the Hapag owner to check the Auth logs.');
  }

  const session = await login.json();
  const signedInAt = Date.now();
  const response = await fetch(url + '/rest/v1/hapag_roles?select=role', {
    headers: { apikey: publishableKey, Authorization: 'Bearer ' + session.access_token },
  });

  if (!response.ok) throw new Error('Could not load your Hapag role. Check the database setup.');

  const roles = await response.json();
  if (roles[0]?.role === 'admin') return { role: 'Admin', token: session.access_token, signedInAt, expiresAt: signedInAt + session.expires_in * 1000 };
  if (roles[0]?.role === 'staff') return { role: 'Staff', token: session.access_token, signedInAt, expiresAt: signedInAt + session.expires_in * 1000 };
  if (roles[0]?.role === 'customer') return { role: 'Customer', token: session.access_token, signedInAt, expiresAt: signedInAt + session.expires_in * 1000 };
  throw new Error('Ask the Hapag administrator to assign your account a role.');
}

export async function createAccount(email, password) {
  const url = supabaseUrl.replace(/\/$/, '');
  const response = await fetch(url + '/auth/v1/signup', {
    method: 'POST',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (response.ok) return;

  const error = await response.json().catch(() => ({}));
  if (error.code === 'signup_disabled') {
    throw new Error('Account creation is disabled in Supabase. Contact the project owner.');
  }
  if (response.status === 429) {
    throw new Error('Too many requests. Wait a moment before trying again.');
  }
  throw new Error(error.msg || error.message || 'Could not create the account.');
}

export async function resetPassword(token, password) {
  const url = supabaseUrl.replace(/\/$/, '');
  const response = await fetch(url + '/auth/v1/user', {
    method: 'PUT',
    headers: {
      apikey: publishableKey,
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password }),
  });
  if (response.ok) return;
  if (response.status === 401 || response.status === 403) {
    throw new Error('This reset session expired. Request a fresh link.');
  }
  const error = await response.json().catch(() => ({}));
  throw new Error(error.msg || error.message || 'Could not update the password.');
}

export async function signOutOfSupabase(token) {
  const url = supabaseUrl.replace(/\/$/, '');
  const response = await fetch(url + '/auth/v1/logout?scope=local', {
    method: 'POST',
    headers: { apikey: publishableKey, Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Supabase could not record the sign-out.');
}

export async function sendPasswordReset(email) {
  const url = supabaseUrl.replace(/\/$/, '');
  const redirect = encodeURIComponent('http://localhost:3000/');
  const response = await fetch(url + '/auth/v1/recover?redirect_to=' + redirect, {
    method: 'POST',
    headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  if (response.ok) return;
  const error = await response.json().catch(() => ({}));
  const code = error.error_code || error.code;
  if (['user_not_found', 'email_not_found'].includes(code)) return;
  if (code === 'over_email_send_rate_limit') {
    throw new Error('Hapag reached its email sending limit. Check your inbox for an earlier link before trying again later.');
  }
  if (code === 'email_address_not_authorized') {
    throw new Error('Hapag’s email service could not send this link. Contact the Hapag owner.');
  }
  if (response.status === 429) {
    throw new Error('Too many reset requests. Check your inbox first, then wait at least a minute before trying again.');
  }
  throw new Error('Could not send a reset link. Try again in a moment.');
}
