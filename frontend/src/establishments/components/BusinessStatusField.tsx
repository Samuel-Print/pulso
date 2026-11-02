import { useId } from 'react';
import { cn } from '../../shared/utils/cn';
import { BUSINESS_STATUS_OPTIONS, BUSINESS_STATUS_STYLES } from '../constants';
import type { BusinessStatus } from '../types';

interface BusinessStatusFieldProps {
  id: string;
  value: string;
  onChange: (value: BusinessStatus) => void;
  error?: string;
}

// Radio cards, one per business status. The selected card takes a 2px border and the soft tint of its status color.
export function BusinessStatusField({ id, value, onChange, error }: BusinessStatusFieldProps) {
  const name = useId();
  const messageId = `${id}-message`;

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={error ? messageId : undefined}
      className="flex min-w-0 flex-col gap-2 outline-none"
    >
      <legend className="sr-only">Estado del negocio</legend>

      <div className="grid gap-3 sm:grid-cols-2">
        {BUSINESS_STATUS_OPTIONS.map((option) => {
          const styles = BUSINESS_STATUS_STYLES[option.value];

          return (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-surface-white p-4 transition-colors',
                error ? 'border-brand-borgona/40' : 'border-line-default',
                styles.checkedBorder,
                styles.checkedTint,
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-accent'
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span aria-hidden="true" className={cn('mt-1 size-3 shrink-0 rounded-full', styles.dot)} />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-brand-ink">{option.label}</span>
                <span className="text-xs text-mute">{option.description}</span>
              </span>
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
