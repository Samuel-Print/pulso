import { ApiError } from '../../auth/services/authApi';
import { getToken } from '../../auth/services/authStorage';

// Same base URL as authApi.ts (it comes from the .env file: VITE_API_URL)
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

// Account data returned by GET /users/me (never includes the password or internal fields)
export interface PerfilUsuario {
  nombreCompleto: string;
  tipoDocumento: string;
  numeroDocumento: string;
  correo: string;
  telefono: string;
}

// Body of PATCH /users/me: only the fields that changed.
// The backend rejects any field the role cannot edit (the document, the role...
// and, for administrators, the email)
export interface ActualizarPerfilPayload {
  nombreCompleto?: string;
  correo?: string;
  telefono?: string;
}

// Generic request for the protected endpoints: it sends the JWT in the Authorization header
// and throws an ApiError (same as login) when the backend answers with an error status.
async function request<T>(path: string, method: 'GET' | 'PATCH', body?: unknown): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken() ?? ''}`
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    // The request never reached the server
    throw new ApiError(0, 'No pudimos conectar con el servidor. Intenta de nuevo.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(response.status, data.mensaje ?? 'Ocurrió un error inesperado', data.errores);
  }

  return data as T;
}

// Reads the account of the signed-in user. The backend answers { cuenta: {...} }
export async function getPerfil() {
  const data = await request<{ cuenta: PerfilUsuario }>('/users/me', 'GET');
  return data.cuenta;
}

// Updates the account (only the fields received). The backend answers { mensaje, cuenta }
export async function actualizarPerfil(payload: ActualizarPerfilPayload) {
  await request('/users/me', 'PATCH', payload);
}