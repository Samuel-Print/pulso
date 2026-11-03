import type { LoginResponse, Usuario } from './authApi';

// Key under which the session is stored in the browser
const KEY = 'pulso_session';

// Removes the session from both storages (used on logout and before saving a new one)
export function clearSession() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(KEY);
}

// Saves the session.
// persistent = true  → localStorage: survives closing the browser ("keep me signed in")
// persistent = false → sessionStorage: erased when the tab is closed
export function saveSession(data: LoginResponse, persistent: boolean) {
  // Clear first so the session never exists in both storages at once
  clearSession();
  (persistent ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(data));
}

// Reads the stored session, or returns null if there is none or it is corrupted
export function getSession(): LoginResponse | null {
  const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as LoginResponse;
  } catch {
    // Invalid JSON (e.g. edited by hand): discard it
    clearSession();
    return null;
  }
}

// Shortcut to get only the JWT, e.g. for the Authorization header of protected requests
export function getToken(): string | null {
  return getSession()?.token ?? null;
}

// Updates some fields of the stored user (e.g. after editing the name in "Mi cuenta")
// keeping the token and the same storage the session already lives in
export function updateSessionUser(cambios: Partial<Usuario>) {
  const session = getSession();
  if (!session) return;

  const persistent = localStorage.getItem(KEY) !== null;
  saveSession({ ...session, usuario: { ...session.usuario, ...cambios } }, persistent);
}