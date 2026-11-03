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

// Soft halo behind each map pin (the status color at low opacity).
// Written out in full so Tailwind generates the classes at build time
export const PIN_HALO_STYLES: Record<BusinessStatus, string> = {
  normal: 'bg-status-normal/25',
  parcial: 'bg-status-parcial/25',
  solo_domicilios: 'bg-status-domicilios/25',
  cerrado_temporalmente: 'bg-status-cerrado/25',
  en_recuperacion: 'bg-status-recuperacion/25'
};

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

// Point used as "you are here" for the "Cerca de mí" sort, in map percent.
// TODO: replace with navigator.geolocation once the establishments have real coordinates
export const SIMULATED_USER_POSITION = { x: 46, y: 42 };

export const MAP_ZONE_LABELS = [
  { name: 'Álamos', x: 25, y: 14 },
  { name: 'Pinares', x: 76, y: 15 },
  { name: 'Centro', x: 47, y: 34 },
  { name: 'Circunvalar', x: 61, y: 70 },
  { name: 'Cuba', x: 15, y: 77 },
  { name: 'Dosquebradas', x: 79, y: 87 }
];
