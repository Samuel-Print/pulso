import { peakOf, type Trajectory } from '../utils/reactivationModel';

interface ReactivationChartProps {
  trajectory: Trajectory;
  // Day marked with the vertical cursor
  day: number;
}

const WIDTH = 640;
const HEIGHT = 260;
const PAD = { top: 16, right: 16, bottom: 28, left: 40 };

// Line chart of the three compartments over the horizon, with the cursor day and the recovering peak marked
export function ReactivationChart({ trajectory, day }: ReactivationChartProps) {
  const days = trajectory.closed.length - 1;
  const total = trajectory.closed[0] + trajectory.recovering[0] + trajectory.active[0];
  const yMax = Math.max(total, 1);
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const x = (d: number) => PAD.left + (days > 0 ? (d / days) * plotW : 0);
  const y = (v: number) => PAD.top + plotH - (v / yMax) * plotH;
  const path = (series: number[]) => series.map((v, d) => `${d === 0 ? 'M' : 'L'}${x(d).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  const peak = peakOf(trajectory.recovering);
  const yTicks = [0, 0.5, 1].map((f) => Math.round(f * yMax));
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * days));

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full" role="img" aria-label="Evolución de negocios cerrados, en recuperación y activos">
      <g className="text-line-default" stroke="currentColor" strokeWidth={1}>
        {yTicks.map((t) => (
          <line key={`y${t}`} x1={PAD.left} x2={WIDTH - PAD.right} y1={y(t)} y2={y(t)} strokeDasharray="3 4" />
        ))}
      </g>
      <g className="fill-mute font-mono text-[10px]">
        {yTicks.map((t) => (
          <text key={`yl${t}`} x={PAD.left - 8} y={y(t) + 3} textAnchor="end">
            {t}
          </text>
        ))}
        {xTicks.map((t) => (
          <text key={`xl${t}`} x={x(t)} y={HEIGHT - 8} textAnchor="middle">
            {t}d
          </text>
        ))}
      </g>

      <g fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <path d={path(trajectory.closed)} className="text-status-cerrado" stroke="currentColor" />
        <path d={path(trajectory.recovering)} className="text-status-recuperacion" stroke="currentColor" />
        <path d={path(trajectory.active)} className="text-status-normal" stroke="currentColor" />
      </g>

      <circle cx={x(peak.day)} cy={y(peak.value)} r={5} className="fill-status-recuperacion stroke-surface-white" strokeWidth={2} />

      <line x1={x(day)} x2={x(day)} y1={PAD.top} y2={PAD.top + plotH} className="stroke-brand-ink" strokeWidth={1} strokeDasharray="4 3" />
    </svg>
  );
}