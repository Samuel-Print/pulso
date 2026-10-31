import { SALES_CHANNEL_OPTIONS } from '../constants';
import type { SalesChannelType } from '../types';
import { cn } from '../../shared/utils/cn';

interface SalesChannelsFieldProps {
  selected: SalesChannelType[];
  onChange: (selected: SalesChannelType[]) => void;
  error?: string;
}

// Group of checkboxes drawn as chips. The checked state is read by CSS (has-checked),
// so the native input keeps handling keyboard focus and screen readers.
export function SalesChannelsField({ selected, onChange, error }: SalesChannelsFieldProps) {
  const toggle = (channel: SalesChannelType) => {
    onChange(
      selected.includes(channel)
        ? selected.filter((item) => item !== channel)
        : [...selected, channel]
    );
  };

  return (
    <fieldset
      id="est-canalesVenta"
      tabIndex={-1}
      aria-describedby={error ? 'est-canalesVenta-error' : undefined}
      className="flex flex-col gap-2 outline-none"
    >
      <legend className="mb-1.5 text-sm font-semibold text-body">Canales de venta</legend>

      <div className="flex flex-wrap gap-2">
        {SALES_CHANNEL_OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              'inline-flex h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors',
              'border-line-border bg-surface-white text-body hover:bg-surface-chip',
              'has-checked:border-brand-ink has-checked:bg-brand-ink has-checked:text-on-dark',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-accent'
            )}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>

      {error ? (
        <p id="est-canalesVenta-error" role="alert" className="text-sm text-brand-borgona">
          {error}
        </p>
      ) : (
        <p className="text-sm text-mute">Selecciona al menos uno. Los enlaces de cada plataforma se vinculan después.</p>
      )}
    </fieldset>
  );
}
