interface ReproductionGaugeProps {
  basic: number;
  effective: number;
  hasClosed: boolean;
}

// Scale end of the bar; larger values are clamped
const GAUGE_MAX = 4;

// Bar with the effective reproduction number and a marker at 1, the threshold between speeding up and slowing down
export function ReproductionGauge({ basic, effective, hasClosed }: ReproductionGaugeProps) {
  const accelerating = hasClosed && effective > 1;
  const fill = Math.min(effective / GAUGE_MAX, 1) * 100;
  const threshold = (1 / GAUGE_MAX) * 100;

  const state = !hasClosed
    ? 'No hay cerrados que reabrir'
    : accelerating
      ? 'La reactivación se acelera'
      : 'La reactivación se frena';

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line-default bg-surface-paper p-4">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-mute">R₀ efectivo</span>
        <span className="font-display text-[28px] font-bold leading-none text-brand-ink">{effective.toFixed(2)}</span>
      </div>

      <div className="relative h-2 rounded-full bg-surface-chip" role="img" aria-label={`R₀ efectivo ${effective.toFixed(2)}`}>
        <div
          className={`h-full rounded-full ${accelerating ? 'bg-status-normal' : 'bg-status-cerrado'}`}
          style={{ width: `${fill}%` }}
        />
        <div className="absolute -top-1 h-4 w-px bg-brand-ink" style={{ left: `${threshold}%` }} />
      </div>

      <div className="flex items-center justify-between text-[13px] text-body-2">
        <span className={`rounded-full px-3 py-1 ${accelerating ? 'bg-status-normal-tint text-status-normal-dark' : 'bg-surface-chip text-body-2'}`}>{state}</span>
        <span className="font-mono">β/γ = {basic.toFixed(2)}</span>
      </div>
    </div>
  );
}
