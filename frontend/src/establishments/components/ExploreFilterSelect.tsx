import { useId } from 'react';
import { ChevronDownIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';

interface ExploreFilterSelectProps {
  // Name of the filter, written inside the pill: "Categoría · Todas"
  label: string;
  // Text of the "no filter" option ("Todas" / "Todos")
  allLabel: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}

// Pill-shaped filter. The native <select> is laid invisibly over the pill, so the keyboard,
// the screen readers and the phone pickers keep working while the pill shows "Filtro · Valor"
export function ExploreFilterSelect({ label, allLabel, value, options, onChange, disabled }: ExploreFilterSelectProps) {
  const id = useId();
  const current = options.find((option) => option.value === value)?.label ?? allLabel;

  return (
    <div
      className={cn(
        'relative inline-flex h-11 items-center gap-2 rounded-full border border-line-border bg-surface-white pl-4 pr-3.5',
        'text-sm text-brand-ink transition-colors hover:border-brand-ink',
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-accent',
        value && 'border-brand-ink',
        disabled && 'opacity-60'
      )}
    >
      <span aria-hidden="true" className="whitespace-nowrap">
        <span className="text-mute">{label} · </span>
        <span className={value ? 'font-semibold' : undefined}>{current}</span>
      </span>
      <ChevronDownIcon className="size-4 shrink-0 text-brand-ink" />

      <select
        id={id}
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 size-full cursor-pointer rounded-full opacity-0 disabled:cursor-not-allowed"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
