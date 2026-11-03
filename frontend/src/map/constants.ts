import { BUSINESS_STATUS_OPTIONS, CHANNEL_ABBREVIATIONS } from '../establishments/constants';
import type { BusinessStatus } from '../establishments/types';
import type { MapChannel, StatusFilter } from './types';

// Chips above the list. "Abierto" groups the businesses working normally
export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'normal', label: 'Abierto' },
  { value: 'parcial', label: 'Parcial' },
  { value: 'solo_domicilios', label: 'Domicilios' },
  { value: 'cerrado_temporalmente', label: 'Cerrado' },
  { value: 'en_recuperacion', label: 'Recuperación' }
];

// Statuses that count as "atendiendo" in the "7 de 10 atendiendo" counter
export const ATTENDING_STATUSES: BusinessStatus[] = ['normal', 'parcial', 'solo_domicilios'];

// Ring around the dot in the detail panel, same idea as the halo (classes written out in full)
export const DOT_RING_STYLES: Record<BusinessStatus, string> = {
  normal: 'ring-status-normal/25',
  parcial: 'ring-status-parcial/25',
  solo_domicilios: 'ring-status-domicilios/25',
  cerrado_temporalmente: 'ring-status-cerrado/25',
  en_recuperacion: 'ring-status-recuperacion/25'
};

// Same abbreviations as the registration preview, but with the short codes of the design
export const MAP_CHANNEL_ABBREVIATIONS: Record<MapChannel, string> = {
  ...CHANNEL_ABBREVIATIONS,
  rappi: 'RP',
  recoger: 'REC'
};

// Full name of a status ("Solo domicilios", "En recuperación"...)
export function getStatusLabel(status: BusinessStatus): string {
  return BUSINESS_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

// Initial view of the map: downtown Pereira. Used while there is nothing to fit
export const PEREIRA_CENTER: [number, number] = [4.8133, -75.6961];
export const DEFAULT_ZOOM = 13;
export const SELECTED_ZOOM = 16;

// Standard OpenStreetMap tiles. The attribution is required by the OSM tile usage policy
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// Hex of each status for the map pins. They read the design tokens, so tokens.css stays the single source
export const PIN_COLORS: Record<BusinessStatus, string> = {
  normal: 'var(--status-normal)',
  parcial: 'var(--status-parcial)',
  solo_domicilios: 'var(--status-domicilios)',
  cerrado_temporalmente: 'var(--status-cerrado)',
  en_recuperacion: 'var(--status-recuperacion)'
};
