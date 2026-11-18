import { cn } from '../../shared/utils/cn';

interface StatCardProps {
  // Uppercase label of the card, e.g. "NEGOCIOS ACTIVOS"
  label: string;
  // Number shown big. "undefined" draws a dash while the data is loading
  value?: number;
  caption: string;
  // Tailwind background class of the small dot before the label (omit for no dot)
  dotClassName?: string;
}

const numberFormat = new Intl.NumberFormat('es-CO');

// Indicator card: label, big number and a short explanation
export function StatCard({ label, value, caption, dotClassName }: StatCardProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-[20px] border border-line-default bg-surface-white p-5.5">
      <div className="flex items-center gap-2">
        {/* Decorative dot: the label already says what the number means */}
        {dotClassName && <span aria-hidden="true" className={cn('size-[9px] shrink-0 rounded-full', dotClassName)} />}
        <p className="font-mono text-[11px] leading-[normal] uppercase tracking-[0.08em] text-mute">{label}</p>
      </div>
      <p className="font-display text-[52px] leading-14 font-bold tracking-[-0.04em] text-brand-ink">
        {value === undefined ? '—' : numberFormat.format(value)}
      </p>
      <p className="text-[13.5px] leading-[normal] text-mute">{caption}</p>
    </div>
  );
}
