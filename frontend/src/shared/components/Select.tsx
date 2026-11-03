import { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { cn } from '../utils/cn';
import { ChevronDownIcon } from './icons';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label: string;
  options: SelectOption[];
  // Text of the empty first option, shown while nothing is selected.
  // If omitted, no empty option is rendered (useful when there is a default value).
  placeholder?: string;
  // Error message: paints the border in burgundy and replaces the hint
  error?: string;
  hint?: string;
}

// Native select with a label and a custom arrow. The className is applied to the wrapper, not to the <select>.
export function Select({ label, options, placeholder, error, hint, id, className, ...rest }: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const messageId = `${selectId}-message`;
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={selectId} className="text-sm font-semibold text-brand-ink">
        {label}
      </label>

      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            'h-11 w-full appearance-none rounded-xl border bg-surface-white pl-4 pr-11 text-base text-body lg:h-12.5',
            'outline-none transition-colors focus:ring-2 focus:ring-brand-ink/15 disabled:cursor-not-allowed disabled:text-mute',
            error ? 'border-brand-borgona' : 'border-line-border focus:border-brand-ink'
          )}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {/* The arrow ignores the pointer so clicks reach the select underneath */}
        <ChevronDownIcon className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-brand-ink" />
      </div>

      {message && (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={cn('text-sm', error ? 'text-brand-borgona' : 'text-mute')}
        >
          {message}
        </p>
      )}
    </div>
  );
}