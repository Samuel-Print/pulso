import { useMemo } from 'react';
import { cn } from '../../shared/utils/cn';
import type { NeighborhoodReactivation } from '../types';
import { simulateNeighborhood } from '../utils/reactivationModel';

interface NeighborhoodTilesProps {
  barrios: ReadonlyArray<NeighborhoodReactivation>;
  beta: number;
  gamma: number;
  horizon: number;
  day: number;
}

// Label of a neighborhood at the queried day, from the slope of its recovering group
function chipFor(barrio: NeighborhoodReactivation, recovering: number[], day: number) {
  if (barrio.cerrados === 0) return 'Sin cerrados';
  if (barrio.enRecuperacion === 0) return 'Sin contagio';
  // On the last day there is no next day, so the slope is read from the previous one
  const last = recovering.length - 1;
  const slope = day < last ? recovering[day + 1] - recovering[day] : day > 0 ? recovering[day] - recovering[day - 1] : 0;
  return slope > 0 ? 'Se acelera' : 'Se frena';
}

// One tile per neighborhood: stacked bar of the three compartments at the queried day
export function NeighborhoodTiles({ barrios, beta, gamma, horizon, day }: NeighborhoodTilesProps) {
  const runs = useMemo(
    () => barrios.map((b) => simulateNeighborhood(b, beta, gamma, horizon)),
    [barrios, beta, gamma, horizon]
  );

  return (
    <ul className="grid grid-cols-3 gap-3">
      {barrios.map((barrio, index) => {
        const t = runs[index];
        const s = t.closed[day];
        const i = t.recovering[day];
        const r = t.active[day];
        const total = Math.max(s + i + r, 1);
        const chip = chipFor(barrio, t.recovering, day);

        return (
          <li key={barrio.nombre} className="flex flex-col gap-2 rounded-xl border border-line-default bg-surface-paper p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[14px] font-semibold text-brand-ink">{barrio.nombre}</span>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 text-[11px]',
                  chip === 'Se acelera' ? 'bg-status-normal-tint text-status-normal-dark' : 'bg-surface-chip text-body-2'
                )}
              >
                {chip}
              </span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-surface-chip">
              <div className="bg-status-cerrado" style={{ width: `${(s / total) * 100}%` }} />
              <div className="bg-status-recuperacion" style={{ width: `${(i / total) * 100}%` }} />
              <div className="bg-status-normal" style={{ width: `${(r / total) * 100}%` }} />
            </div>
            <p className="font-mono text-[11px] text-mute">
              {Math.round(s)} cerrados · {Math.round(i)} en recuperación · {Math.round(r)} activos
            </p>
          </li>
        );
      })}
    </ul>
  );
}