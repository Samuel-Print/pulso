import { STATUS_ROWS } from '../constants';
import type { EstablishmentStatistics } from '../types';

interface StatusBreakdownProps {
  porEstado: EstablishmentStatistics['porEstado'];
}

// Stacked bar plus a legend with how many businesses are in each status
export function StatusBreakdown({ porEstado }: StatusBreakdownProps) {
  const total = STATUS_ROWS.reduce((sum, { code }) => sum + porEstado[code], 0);

  return (
    <section
      aria-labelledby="estadisticas-por-estado"
      className="flex w-100 shrink-0 flex-col gap-4 rounded-[20px] border border-line-default bg-surface-white p-6.5"
    >
      <h2 id="estadisticas-por-estado" className="font-display text-[22px] leading-[normal] font-bold tracking-[-0.02em] text-brand-ink">
        Negocios por estado
      </h2>

      {/* Stacked bar: each segment is as wide as its share of the total.
          With no businesses the empty track is kept so the card does not change height */}
      <div aria-hidden="true" className="flex h-4 overflow-hidden rounded-full bg-surface-chip">
        {total > 0 &&
          STATUS_ROWS.map(({ code, segment }) => (
            <span
              key={code}
              className={`h-full shrink-0 ${segment}`}
              style={{ width: `${(porEstado[code] / total) * 100}%` }}
            />
          ))}
      </div>

      {total === 0 && <p className="text-sm text-mute">Aún no hay negocios para mostrar por estado.</p>}

      <ul className="flex flex-col gap-4">
        {STATUS_ROWS.map(({ code, label, dot }) => (
          <li key={code} className="flex items-center gap-2.5">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${dot}`} />
            <span className="text-[14.5px] leading-[normal] text-brand-ink">{label}</span>
            <span className="ml-auto font-mono text-[12.5px] leading-[normal] text-body-2">{porEstado[code]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
