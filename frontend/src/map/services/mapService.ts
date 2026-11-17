import { api } from '../../shared/services/api';
import type { ApiMapEstablishment, ApiMapResponse, MapChannel, MapEstablishment } from '../types';

// Public endpoint: the citizen does not need to log in (CLI-06)
const MAP_URL = '/establishments/map';

// Only http(s) links are used as href, so a bad value saved by a merchant can never become "javascript:..."
function safeUrl(value: string | undefined): string | undefined {
  const text = value?.trim();
  if (!text) return undefined;
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

// Instagram can be saved as "@mi_negocio" or as a full link (the form accepts both)
function instagramUrlOf(item: ApiMapEstablishment): string | undefined {
  const fromChannel = item.canalesVenta.find((c) => c.tipo === 'instagram')?.enlace;
  const fromNetwork = item.redesSociales.find((r) => r.red.toLowerCase() === 'instagram')?.enlace;
  const raw = (fromChannel || fromNetwork || '').trim();
  if (!raw) return undefined;
  if (raw.startsWith('@')) return `https://instagram.com/${raw.slice(1)}`;
  return safeUrl(raw);
}

function minutesSince(isoDate: string | null): number {
  if (!isoDate) return 0;
  const time = new Date(isoDate).getTime();
  return Number.isFinite(time) ? Math.max(0, Math.round((Date.now() - time) / 60000)) : 0;
}

// Translates the API shape into the one the screen components already use
export function toMapEstablishment(item: ApiMapEstablishment): MapEstablishment {
  const linkOf = (type: string) => item.canalesVenta.find((c) => c.tipo === type)?.enlace;
  const canales: MapChannel[] = [...new Set(item.canalesVenta.map((c) => c.tipo))];

  return {
    id: item.id,
    nombre: item.nombre,
    categoria: item.categoria ?? 'Sin categoría',
    // The API field "zona" is only punto_fijo / movil, so the neighborhood is what people filter by
    zona: item.barrioSector,
    sector: item.direccion,
    estadoNegocio: item.estadoNegocio,
    mensajeDelDia: item.mensajePulso?.trim() || undefined,
    descripcion: item.descripcion,
    horario: item.horario,
    telefono: item.telefono,
    whatsappUrl: safeUrl(linkOf('whatsapp')),
    instagramUrl: instagramUrlOf(item),
    rappiUrl: safeUrl(linkOf('rappi')),
    webUrl: safeUrl(linkOf('web')),
    canales,
    actualizadoHaceMin: minutesSince(item.actualizadaEn),
    lat: item.lat,
    lng: item.lng
  };
}

export async function getMapEstablishments(signal?: AbortSignal): Promise<MapEstablishment[]> {
  const { data } = await api.get<ApiMapResponse>(MAP_URL, { signal });
  return (data.establecimientos ?? []).map(toMapEstablishment);
}

// One public business, for screens that open on their own URL (e.g. the mini-store).
// The map list is the public source of establishments, so it is searched by id. Returns null if not found
export async function getMapEstablishment(id: string, signal?: AbortSignal): Promise<MapEstablishment | null> {
  const list = await getMapEstablishments(signal);
  return list.find((item) => item.id === id) ?? null;
}