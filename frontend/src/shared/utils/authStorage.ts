import { getSession } from '../../auth/services/authStorage';

// Legacy key. Nothing writes it anymore: the login saves the whole session under "pulso_session"
// (see auth/services/authStorage.ts). It is only read as a fallback.
const TOKEN_KEY = 'pulso_token';

// Token used by the axios client (shared/services/api.ts) for every protected request.
// It comes from the session the login saved, whether the user chose "keep me signed in"
// (localStorage) or not (sessionStorage). Every access is wrapped because the browser can
// block storage (private mode, blocked site data).
export function getToken(): string | null {
  try {
    const token = getSession()?.token;
    if (token) return token;
  } catch {
    // Storage blocked: try the legacy key below
  }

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