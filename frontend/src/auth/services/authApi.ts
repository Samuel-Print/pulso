// Base URL of the backend. It comes from the .env file (VITE_API_URL);
// if it is not defined, it falls back to the local development server
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

// Basic data of the signed-in user (never includes the password or its hash)
export interface Usuario {
  id: string;
  nombreCompleto: string;
  correo: string;
  rol: string;
}

// Body sent to POST /auth/login
export interface LoginPayload {
  correo: string;
  contrasena: string;
}

// Successful login response: the JWT and the user data
export interface LoginResponse {
  token: string;
  usuario: Usuario;
}

// Error that carries the HTTP status and the message sent by the backend,
// so the UI can show it directly (e.g. 401 invalid credentials, 403 disabled account)
export class ApiError extends Error {
  status: number;
  // Per-field errors, only present in 400 validation responses
  errores?: Record<string, string>;

  constructor(status: number, message: string, errores?: Record<string, string>) {
    super(message);
    this.status = status;
    this.errores = errores;
  }
}

// Sends the credentials to the backend and returns the session data.
// Throws an ApiError if the request fails or the backend answers with an error status
export async function login(payload: LoginPayload): Promise<LoginResponse> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    // The request never reached the server: no connection, server down or blocked by CORS.
    // Status 0 means "no HTTP response"
    throw new ApiError(0, 'No pudimos conectar con el servidor. Intenta de nuevo.');
  }

  // If the body is not valid JSON, fall back to an empty object instead of crashing
  const data = await response.json().catch(() => ({}));

  // Any 4xx or 5xx status: surface the backend message (or a generic one)
  if (!response.ok) {
    throw new ApiError(response.status, data.mensaje ?? 'Ocurrió un error inesperado', data.errores);
  }

  return data as LoginResponse;
}

//generic request for the public endpoints (no token)
export async function publicRequest<T>(path: string, method: 'GET' | 'POST', body?: unknown): Promise<T>{
  let response: Response;

  try{
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  }catch {
    throw new ApiError(0, 'No pudimos conectar con el servidor. Intenta de nuevo.');
  }
  const data = await response.json().catch(() => ({}));

  if (!response.ok){
    throw new ApiError(response.status, data.mensaje ?? 'Ocurrió un error inesperado', data.errores);
  }

  return data as T;
}

//body sent to post /users/register (the role is never sent)
export interface RegisterPayload {
  nombreCompleto: string;
  tipoDocumento: string;
  numeroDocumento: string;
  correo: string;
  telefono: string;
  contrasena: string;
  aceptoTerminos: boolean;
  autorizoTratamientoDatos: boolean;
}

export interface RegisterResponse {
  mensaje: string;
  usuario: Usuario;
}

//creates seller account, throws an ApiError
export function register(payload: RegisterPayload){
  return publicRequest<RegisterResponse>('/users/register', 'POST', payload);
}