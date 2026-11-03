import { useId } from 'react';
import { CheckIcon, ChevronDownIcon, TargetIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';
import { STATUS_FILTERS } from '../constants';
import type { StatusFilter } from '../types';
import { StatusDot } from './StatusDot';

interface ListFiltersProps {
  status: StatusFilter;
  onStatusChange: (value: StatusFilter) => void;
  counts: Record<StatusFilter, number>;
  categories: string[];
  category: string;
  onCategoryChange: (value: string) => void;
  zones: string[];
  zone: string;
  onZoneChange: (value: string) => void;
  nearby: boolean;
  onNearbyToggle: () => void;
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}

// Compact select with its label on top. Same arrow as the shared Select, but smaller for the filter bar
function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  const id = useId();

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <label htmlFor={id} className="font-mono text-[10px] uppercase tracking-wider text-mute">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            'h-10 w-full appearance-none rounded-xl border border-line-border bg-surface-white pl-3 pr-9 text-sm text-body',
            'outline-none transition-colors focus:border-brand-ink focus:ring-2 focus:ring-brand-ink/15'
          )}
        >
          <option value="">Todas</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink" />
      </div>
    </div>
  );
}

// Status chips, category and zone selects and the "Cerca de mí" button
export function ListFilters({
  status,
  onStatusChange,
  counts,
  categories,
  category,
  onCategoryChange,
  zones,
  zone,
  onZoneChange,
  nearby,
  onNearbyToggle
}: ListFiltersProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Status chips. They behave like radio buttons: only one is active at a time */}
      <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map(({ value, label }) => {
          const active = status === value;
          return (
            <button
              key={value}
              type="button"
              onClick={() => onStatusChange(value)}
              aria-pressed={active}
              className={cn(
                'inline-flex cursor-pointer h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink',
                active
                  ? 'border-brand-ink bg-brand-ink text-on-dark'
                  : 'border-line-default bg-surface-white text-brand-ink hover:border-line-border'
              )}
            >
              {value !== 'todos' && <StatusDot status={value} />}
              {label}
              <span className={cn('font-mono text-[11px]', active ? 'text-soft-2' : 'text-mute')}>
                {counts[value]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-end gap-2">
        <FilterSelect label="Categoría" value={category} options={categories} onChange={onCategoryChange} />
        <FilterSelect label="Zona" value={zone} options={zones} onChange={onZoneChange} />
        <button
          type="button"
          onClick={onNearbyToggle}
          aria-pressed={nearby}
          className={cn(
            'inline-flex h-10 cursor-pointer shrink-0 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink',
            nearby
              ? 'border-brand-ink bg-brand-ink text-on-dark'
              : 'border-line-border bg-surface-white text-brand-ink hover:bg-surface-chip'
          )}
        >
          {nearby ? <CheckIcon className="size-3.5" /> : <TargetIcon className="size-3.5" />}
          Cerca de mí
        </button>
      </div>
    </div>
  );
}
