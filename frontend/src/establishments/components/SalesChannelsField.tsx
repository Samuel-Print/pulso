import { cn } from '../../shared/utils/cn';
import { CheckIcon } from '../../shared/components/icons';
import { SALES_CHANNEL_OPTIONS } from '../constants';
import type { SalesChannelType } from '../types';

interface SalesChannelsFieldProps {
  id: string;
  selected: SalesChannelType[];
  onChange: (channels: SalesChannelType[]) => void;
  error?: string;
}

// Pill-shaped toggles. Each pill wraps a hidden checkbox; a selected pill is filled and shows a check mark.
export function SalesChannelsField({ id, selected, onChange, error }: SalesChannelsFieldProps) {
  const messageId = `${id}-message`;

  const toggle = (channel: SalesChannelType) => {
    onChange(selected.includes(channel) ? selected.filter((item) => item !== channel) : [...selected, channel]);
  };

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={error ? messageId : undefined}
      className="flex min-w-0 flex-col gap-2 outline-none"
    >
      <legend className="sr-only">Canales de venta</legend>

      <div className="flex flex-wrap gap-2">
        {SALES_CHANNEL_OPTIONS.map((option) => {
          const checked = selected.includes(option.value);

          return (
            <label
              key={option.value}
              className={cn(
                'inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
                'has-checked:border-brand-ink has-checked:bg-brand-ink has-checked:text-on-dark',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-accent',
                checked ? '' : cn('bg-surface-white text-body', error ? 'border-brand-borgona' : 'border-line-border')
              )}
            >
              <input
                type="checkbox"
                value={option.value}
                checked={checked}
                onChange={() => toggle(option.value)}
                className="sr-only"
              />
              {checked && <CheckIcon className="size-3.5" />}
              {option.label}
            </label>
          );
        })}
      </div>

      {error && (
        <p id={messageId} role="alert" className="text-sm text-brand-borgona">
          {error}
        </p>
      )}
    </fieldset>
  );
}
