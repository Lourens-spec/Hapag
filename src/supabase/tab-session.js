const key = 'hapag-tab-session';

export function readSession() {
  try {
    const account = JSON.parse(sessionStorage.getItem(key));
    if (account?.token && account.expiresAt > Date.now()
        && ['Admin', 'Staff', 'Customer'].includes(account.role)) {
      return account;
    }
    saveSession(null);
  } catch {
    // Sign-in can still work in memory if browser storage is blocked.
  }
  return null;
}

export function saveSession(account) {
  try {
    if (account) sessionStorage.setItem(key, JSON.stringify(account));
    else sessionStorage.removeItem(key);
  } catch {
    // Browser storage is optional.
  }
}
