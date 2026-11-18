// Relative time in Spanish: "hace 12 min", "hace 3 h", "ayer", "hace 3 días".
// After a month it shows the date. "now" is passed in so the text refreshes with useNow
export function timeAgo(iso: string | null, now: number): string {
  if (!iso) return '';

  const date = new Date(iso);
  const minutes = Math.floor(Math.max(0, now - date.getTime()) / 60_000);

  if (minutes < 1) return 'ahora mismo';
  if (minutes < 60) return `hace ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'ayer';
  if (days < 30) return `hace ${days} días`;

  return date.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
}