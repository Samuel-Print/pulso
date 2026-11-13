import type { LatLng, MapEstablishment, StatusFilter } from './types';

// Lowercase and without accents, so "cafe" finds "Café"
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

// "hace 12 min", "hace 3 h", "hace 2 días"
export function formatUpdated(minutes: number): string {
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
}

export interface EstablishmentFilters {
  search: string;
  status: StatusFilter;
  // Empty string means "Todas"
  category: string;
  zone: string;
  nearby: boolean;
  // Where the person is. "Cerca de mí" only sorts when this is known
  userPosition: LatLng | null;
}

// Distance in kilometers between two points on Earth (haversine formula)
export function distanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Applies the search box, the status chips and the selects. With "Cerca de mí" it sorts by distance
export function filterEstablishments(
  establishments: MapEstablishment[],
  { search, status, category, zone, nearby, userPosition }: EstablishmentFilters
): MapEstablishment[] {
  const query = normalize(search);

  const result = establishments.filter((item) => {
    if (status !== 'todos' && item.estadoNegocio !== status) return false;
    if (category && item.categoria !== category) return false;
    if (zone && item.zona !== zone) return false;
    if (!query) return true;

    const searchable = normalize(
      [item.nombre, item.categoria, item.zona, item.sector, item.descripcion, item.mensajeDelDia ?? ''].join(' ')
    );
    return searchable.includes(query);
  });

  if (!nearby || !userPosition) return result;
  return [...result].sort((a, b) => distanceKm(userPosition, a) - distanceKm(userPosition, b));
}

// Link to ask a business about a product through WhatsApp, with the message already written.
// Uses the link the merchant saved in "Canales de venta"; without one, the business phone (57 = Colombia).
// Returns undefined when the business does not sell through WhatsApp
export function whatsappProductLink(establishment: MapEstablishment, message: string): string | undefined {
  if (!establishment.canales.includes('whatsapp')) return undefined;

  const phone = establishment.telefono.replace(/\D/g, '');
  const base = establishment.whatsappUrl ?? (phone ? `https://wa.me/57${phone}` : undefined);
  if (!base) return undefined;

  try {
    const url = new URL(base);
    url.searchParams.set('text', message);
    return url.href;
  } catch {
    return base;
  }
}
