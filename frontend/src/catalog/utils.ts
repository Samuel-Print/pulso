import { api } from '../shared/services/api';
import { MISSING_FIELD_LABELS } from './constants';
import type { MissingField } from './types';

// "$ 2.500" (Colombian format). Accepts a number or the digits typed in the form
export function formatPrice(value: number | string | undefined | null): string {
  if (value === undefined || value === null || value === '') return '';
  const amount = Number(value);
  return Number.isFinite(amount) ? `$ ${amount.toLocaleString('es-CO')}` : '';
}

// The backend saves photos as "/uploads/productos/x.jpg", served by the API server itself
// (not by Vite). This turns that path into a full URL: "http://localhost:3000/uploads/..."
export function photoSrc(path: string): string {
  if (/^(https?:|blob:|data:)/i.test(path)) return path;
  const origin = new URL(api.defaults.baseURL ?? '', window.location.origin).origin;
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}

// "Falta: descripción, precio y foto"
export function describeMissing(missing: MissingField[]): string {
  const names = missing.map((item) => MISSING_FIELD_LABELS[item.campo] ?? item.campo);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

// Price stored as a number -> digits for the form field ("" when there is none)
export function priceToDigits(price: number | undefined): string {
  return typeof price === 'number' && price > 0 ? String(Math.round(price)) : '';
}

// Lowercase text without accents, so that "cafe" finds "Café de origen"
export function normalizeText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
