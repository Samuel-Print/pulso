// The session token returned by POST /api/auth/login is kept in localStorage.
// Every access is wrapped because the browser can block storage (private mode, blocked site data).
const TOKEN_KEY = 'pulso_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Without storage the session only lasts until the page is reloaded
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to clear when storage is unavailable
  }
}
