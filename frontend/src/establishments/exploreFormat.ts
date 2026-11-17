import { formatUpdated } from '../map/utils';

// Text of an option from its value ("cerrado_temporalmente" -> "Cerrado temporalmente")
export const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? value;

// "hace 12 min", "hace 3 h"... or "—" when the date is missing or broken
export function updatedText(iso: string | null): string {
  if (!iso) return '—';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '—';
  return formatUpdated(Math.max(0, Math.round((Date.now() - time) / 60000)));
}