import { useId } from 'react';
import { cn } from '../../shared/utils/cn';
import type { Option } from '../constants';

interface SegmentedControlProps<T extends string> {
  // Id of the fieldset, used to move the focus here when the value has an error
  id: string;
  legend: string;
  options: Option<T>[];
  value: string;
  onChange: (value: T) => void;
  error?: string;
}

// Two-or-three way switch built on radio inputs: the native input handles keyboard and screen readers,
// and the label that wraps it paints the selected segment through :has(:checked).
export function SegmentedControl<T extends string>({
  id,
  legend,
  options,
  value,
  onChange,
  error
}: SegmentedControlProps<T>) {
  const name = useId();
  const messageId = `${id}-message`;

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={error ? messageId : undefined}
      className="flex min-w-0 flex-col gap-1.5 outline-none"
    >
      <legend className="mb-1.5 text-sm font-semibold text-body">{legend}</legend>

      <div
        className={cn(
          'grid h-12 gap-1 rounded-xl border bg-surface-chip p-1',
          error ? 'border-brand-borgona' : 'border-line-border'
        )}
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              'flex cursor-pointer items-center justify-center rounded-lg text-sm font-semibold text-body transition-colors',
              'has-checked:bg-brand-ink has-checked:text-on-dark has-focus-visible:ring-2 has-focus-visible:ring-brand-accent'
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
            {option.label}
          </label>
        ))}
      </div>

      {error && (
        <p id={messageId} role="alert" className="text-sm text-brand-borgona">
          {error}
        </p>
      )}
    </fieldset>
  );
}
