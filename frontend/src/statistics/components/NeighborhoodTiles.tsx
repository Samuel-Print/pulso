import { useMemo } from 'react';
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
  const next = recovering[Math.min(day + 1, recovering.length - 1)];
  return next > recovering[day] ? 'Se acelera' : 'Se frena';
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

        return (
          <li key={barrio.nombre} className="flex flex-col gap-2 rounded-xl border border-white/10 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[14px] font-semibold text-white">{barrio.nombre}</span>
              <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/80">
                {chipFor(barrio, t.recovering, day)}
              </span>
            </div>
            <div className="flex h-2 overflow-hidden rounded-full bg-white/10">
              <div className="bg-status-cerrado" style={{ width: `${(s / total) * 100}%` }} />
              <div className="bg-status-recuperacion" style={{ width: `${(i / total) * 100}%` }} />
              <div className="bg-status-normal" style={{ width: `${(r / total) * 100}%` }} />
            </div>
            <p className="font-mono text-[11px] text-white/60">
              {Math.round(s)} cerrados · {Math.round(i)} en recuperación · {Math.round(r)} activos
            </p>
          </li>
        );
      })}
    </ul>
  );
}
