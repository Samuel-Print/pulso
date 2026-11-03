import { SIMULATED_USER_POSITION } from './constants';
import type { MapEstablishment, StatusFilter } from './types';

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
}

function distanceToUser({ posicion }: MapEstablishment): number {
  return Math.hypot(posicion.x - SIMULATED_USER_POSITION.x, posicion.y - SIMULATED_USER_POSITION.y);
}

// Applies the search box, the status chips and the selects. With "Cerca de mí" it sorts by distance
export function filterEstablishments(
  establishments: MapEstablishment[],
  { search, status, category, zone, nearby }: EstablishmentFilters
): MapEstablishment[] {
  const query = normalize(search);

  const result = establishments.filter((item) => {
    if (status !== 'todos' && item.estadoNegocio !== status) return false;
    if (category && item.categoria !== category) return false;
    if (zone && item.zona !== zone) return false;
    if (!query) return true;

    const searchable = normalize(
      [item.nombre, item.categoria, item.zona, item.sector, item.descripcion, item.mensajeDelDia].join(' ')
    );
    return searchable.includes(query);
  });

  return nearby ? [...result].sort((a, b) => distanceToUser(a) - distanceToUser(b)) : result;
}
