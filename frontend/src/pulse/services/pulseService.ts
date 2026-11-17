import { api } from '../../shared/services/api';
import type { PulseBusiness, PulseChanges, PulseEntry, PulseStatus } from '../types';

// The "api" client already includes "/api" and sends the token
const BASE = '/establishments';

// Shape sent by the API: in the detail the category comes populated as { nombre }
interface RawBusiness {
  _id: string;
  nombre: string;
  categoriaId?: { nombre?: string } | string | null;
  barrioSector?: string;
  estadoNegocio: PulseStatus;
  mensajePulso?: string;
  activo?: boolean;
  ultimaActualizacionPulso?: string | null;
  fechaActualizacion?: string | null;
}

const toBusiness = (raw: RawBusiness): PulseBusiness => ({
  id: String(raw._id),
  nombre: raw.nombre,
  categoria: raw.categoriaId && typeof raw.categoriaId === 'object' ? (raw.categoriaId.nombre ?? '') : '',
  barrioSector: raw.barrioSector ?? '',
  estadoNegocio: raw.estadoNegocio,
  mensajePulso: raw.mensajePulso ?? '',
  activo: raw.activo !== false,
  actualizadoEn: raw.ultimaActualizacionPulso ?? raw.fechaActualizacion ?? null
});

// Businesses owned by the signed-in user (enabled and disabled)
export async function listOwnBusinesses(): Promise<PulseBusiness[]> {
  const { data } = await api.get<{ establecimientos?: RawBusiness[] }>(`${BASE}/propios`);
  return (data.establecimientos ?? []).map(toBusiness);
}

// Full detail of one of the user's businesses
export async function getOwnBusiness(id: string): Promise<PulseBusiness> {
  const { data } = await api.get<{ establecimiento: RawBusiness }>(`${BASE}/propios/${id}`);
  return toBusiness(data.establecimiento);
}

// Saves a pulso: the status, the note for the clients, or both. Send only what changed.
// It returns just the fields that can change, so the screen keeps the rest (category, barrio...)
export async function savePulse(
  id: string,
  changes: PulseChanges
): Promise<Pick<PulseBusiness, 'estadoNegocio' | 'mensajePulso' | 'actualizadoEn'>> {
  const { data } = await api.put<{ establecimiento: RawBusiness }>(`${BASE}/propios/${id}/pulso`, changes);
  const business = toBusiness(data.establecimiento);

  return {
    estadoNegocio: business.estadoNegocio,
    mensajePulso: business.mensajePulso,
    actualizadoEn: business.actualizadoEn
  };
}

// Last pulsos of a business, newest first
export async function listPulses(id: string): Promise<PulseEntry[]> {
  const { data } = await api.get<{ pulsos?: PulseEntry[] }>(`${BASE}/propios/${id}/pulsos`);
  return data.pulsos ?? [];
}

// Shows (enabled) or hides (disabled) the business in Pulso. Nothing is deleted
export async function setBusinessEnabled(id: string, enabled: boolean): Promise<void> {
  await api.patch(`${BASE}/${id}/${enabled ? 'habilitar' : 'deshabilitar'}`);
}