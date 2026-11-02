import axios from 'axios';

export interface ApiFieldError {
  campo: string;
  mensaje: string;
}

export interface ParsedApiError {
  status?: number;
  mensaje: string;
  errores: ApiFieldError[];
}

const NETWORK_ERROR = 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
const UNKNOWN_ERROR = 'Ocurrió un error inesperado. Inténtalo de nuevo.';

// The API answers errors as { mensaje, errores?: [{ campo, mensaje }] }.
// A request that never reached the server has no response, which is reported as a connection problem.
export function parseApiError(error: unknown): ParsedApiError {
  if (!axios.isAxiosError(error)) {
    return { mensaje: UNKNOWN_ERROR, errores: [] };
  }

  if (!error.response) {
    return { mensaje: NETWORK_ERROR, errores: [] };
  }

  const data = error.response.data as { mensaje?: unknown; errores?: unknown } | undefined;
  const mensaje = typeof data?.mensaje === 'string' ? data.mensaje : UNKNOWN_ERROR;
  const errores = Array.isArray(data?.errores)
    ? (data.errores as unknown[]).filter(
        (item): item is ApiFieldError =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as ApiFieldError).campo === 'string' &&
          typeof (item as ApiFieldError).mensaje === 'string'
      )
    : [];

  return { status: error.response.status, mensaje, errores };
}
