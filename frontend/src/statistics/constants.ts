import type { BusinessStatusCode } from './types';

// Order, text and color of each business status in the "Negocios por estado" card.
// The color classes are written in full so Tailwind can find them when it builds the CSS.
export const STATUS_ROWS: ReadonlyArray<{
  code: BusinessStatusCode;
  label: string;
  dot: string;
  segment: string;
}> = [
  { code: 'normal', label: 'Funcionando normalmente', dot: 'bg-status-normal', segment: 'bg-status-normal' },
  { code: 'parcial', label: 'Funcionando parcialmente', dot: 'bg-status-parcial', segment: 'bg-status-parcial' },
  { code: 'solo_domicilios', label: 'Solo domicilios', dot: 'bg-status-domicilios', segment: 'bg-status-domicilios' },
  { code: 'cerrado_temporalmente', label: 'Cerrado temporalmente', dot: 'bg-status-cerrado', segment: 'bg-status-cerrado' },
  { code: 'en_recuperacion', label: 'En recuperación', dot: 'bg-status-recuperacion', segment: 'bg-status-recuperacion' }
];
