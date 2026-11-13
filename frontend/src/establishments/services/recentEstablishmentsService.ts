import { api } from '../../shared/services/api';
import type { BusinessStatus } from '../types';

// Public endpoint: the landing page does not need a session
const RECENT_URL = '/establishments/recientes';

// One establishment exactly as GET /api/establishments/recientes sends it
export interface ApiRecentEstablishment {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string | null;
  barrioSector: string;
  estadoNegocio: BusinessStatus;
  actualizadaEn: string | null;
}

interface ApiRecentResponse {
  mensaje: string;
  total: number;
  establecimientos: ApiRecentEstablishment[];
}

// The most recently created establishments (4 by default)
export async function getRecentEstablishments(
  limit = 4,
  signal?: AbortSignal
): Promise<ApiRecentEstablishment[]> {
  const { data } = await api.get<ApiRecentResponse>(RECENT_URL, { params: { limit }, signal });
  return data.establecimientos ?? [];
}
