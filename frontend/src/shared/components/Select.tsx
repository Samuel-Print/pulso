import { useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  label: string;
  options: SelectOption[];
  // Text of the empty first option, shown while nothing is selected
  placeholder?: string;
  // Error message: paints the border in burgundy and replaces the hint
  error?: string;
  hint?: string;
}

// Native select with a label. The className is applied to the wrapper, not to the <select>.
export function Select({
  label,
  options,
  placeholder = 'Selecciona una opción',
  error,
  hint,
  id,
  className,
  ...rest
}: SelectProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const messageId = `${selectId}-message`;
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={selectId} className="text-sm font-semibold text-body">
        {label}
      </label>

      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'h-12 w-full rounded-xl border bg-surface-white px-3 text-base text-brand-ink',
          'outline-none transition-colors',
          error ? 'border-brand-borgona' : 'border-line-border focus:border-brand-ink'
        )}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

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
