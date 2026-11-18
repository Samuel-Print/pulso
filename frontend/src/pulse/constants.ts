import type { PulseStatus } from './types';

// Maximum length of the note for the clients (same limit as the backend)
export const MESSAGE_MAX = 140;

export interface StatusOptionData {
  value: PulseStatus;
  label: string;
  description: string;
}

// The five statuses the person can pick, in the order of the design
export const STATUS_OPTIONS: StatusOptionData[] = [
  { value: 'normal', label: 'Funcionando normalmente', description: 'Atiendes con normalidad' },
  { value: 'parcial', label: 'Funcionando parcialmente', description: 'Algunos productos u horarios' },
  { value: 'solo_domicilios', label: 'Solo domicilios', description: 'Solo entregas, sin atención en local' },
  { value: 'cerrado_temporalmente', label: 'Cerrado temporalmente', description: 'No atiendes por ahora' },
  { value: 'en_recuperacion', label: 'En recuperación', description: 'Reabriendo poco a poco' }
];

// Colors of each status, taken from the design tokens (status-*).
// The class names are written in full so Tailwind can find them
export const STATUS_THEME: Record<
  PulseStatus,
  { dot: string; tint: string; border: string; ringIdle: string; ringActive: string }
> = {
  normal: {
    dot: 'bg-status-normal',
    tint: 'bg-status-normal-tint',
    border: 'border-status-normal',
    ringIdle: 'bg-status-normal-tint',
    ringActive: 'bg-status-normal/25'
  },
  parcial: {
    dot: 'bg-status-parcial',
    tint: 'bg-status-parcial-tint',
    border: 'border-status-parcial',
    ringIdle: 'bg-status-parcial-tint',
    ringActive: 'bg-status-parcial/25'
  },
  solo_domicilios: {
    dot: 'bg-status-domicilios',
    tint: 'bg-status-domicilios-tint',
    border: 'border-status-domicilios',
    ringIdle: 'bg-status-domicilios-tint',
    ringActive: 'bg-status-domicilios/25'
  },
  cerrado_temporalmente: {
    dot: 'bg-status-cerrado',
    tint: 'bg-status-cerrado-tint',
    border: 'border-status-cerrado',
    ringIdle: 'bg-status-cerrado-tint',
    ringActive: 'bg-status-cerrado/25'
  },
  en_recuperacion: {
    dot: 'bg-status-recuperacion',
    tint: 'bg-status-recuperacion-tint',
    border: 'border-status-recuperacion',
    ringIdle: 'bg-status-recuperacion-tint',
    ringActive: 'bg-status-recuperacion/25'
  }
};

// Text of a status ("solo_domicilios" -> "Solo domicilios")
export const statusLabel = (status: PulseStatus): string =>
  STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;