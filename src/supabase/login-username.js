const prefix = 'hapag-login-email-';
const usernames = ['admin', 'staff'];

export function loginEmail(input) {
  const value = input.trim().toLowerCase();
  if (value.includes('@')) return value;
  if (!usernames.includes(value)) {
    throw new Error('Enter admin, staff, or your email address.');
  }

  let email;
  try {
    email = localStorage.getItem(prefix + value);
  } catch {
    // Email sign-in still works when browser storage is unavailable.
  }
  if (!email) {
    throw new Error('Sign in once with your ' + value + ' email on this browser to set up this username.');
  }
  return email;
}

export function rememberUsername(role, email) {
  const username = role.toLowerCase();
  if (!usernames.includes(username)) return;
  try {
    localStorage.setItem(prefix + username, email);
  } catch {
    // Saving the username is optional.
  }
}
