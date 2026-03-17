function parseUser(rawUser) {
  try {
    return rawUser ? JSON.parse(rawUser) : null;
  } catch {
    return null;
  }
}

export function getToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token') || null;
}

export function getStoredUser() {
  return parseUser(localStorage.getItem('user')) || parseUser(sessionStorage.getItem('user'));
}

export function setAuthSession({ token, user, rememberMe }) {
  clearAuthSession();

  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem('token', token);
  storage.setItem('user', JSON.stringify(user));
}

export function setStoredUser(user) {
  if (localStorage.getItem('token')) {
    localStorage.setItem('user', JSON.stringify(user));
  }

  if (sessionStorage.getItem('token')) {
    sessionStorage.setItem('user', JSON.stringify(user));
  }
}

export function clearAuthSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
}
