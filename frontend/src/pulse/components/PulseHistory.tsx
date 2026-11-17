import { cn } from '../../shared/utils/cn';
import { STATUS_THEME, statusLabel } from '../constants';
import { timeAgo } from '../utils/timeAgo';
import type { PulseEntry } from '../types';

interface PulseHistoryProps {
  entries: PulseEntry[];
  // Current time, to refresh the relative dates
  now: number;
}

// "Historial de pulsos": the last status changes of the business
export function PulseHistory({ entries, now }: PulseHistoryProps) {
  if (entries.length === 0) {
    return <p className="text-mute">Aún no hay cambios registrados.</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-3 text-brand-ink">
            <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', STATUS_THEME[entry.estadoNegocio].dot)} />
            <span className="truncate">{statusLabel(entry.estadoNegocio)}</span>
          </span>
          <span className="shrink-0 font-mono text-xs text-mute">{timeAgo(entry.fecha, now)}</span>
        </li>
      ))}
    </ul>
  );
}