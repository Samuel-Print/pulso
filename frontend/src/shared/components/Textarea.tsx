import { useId } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  // Error message: paints the border in burgundy and replaces the hint
  error?: string;
  hint?: string;
}

// Multi-line text field with a label. The className is applied to the wrapper, not to the <textarea>.
export function Textarea({ label, error, hint, id, className, rows = 4, ...rest }: TextareaProps) {
  const autoId = useId();
  const textareaId = id ?? autoId;
  const messageId = `${textareaId}-message`;
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={textareaId} className="text-sm font-semibold text-body">
        {label}
      </label>

      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          'w-full resize-y rounded-xl border bg-surface-white px-4 py-3 text-base text-brand-ink',
          'outline-none transition-colors placeholder:text-placeholder',
          error ? 'border-brand-borgona' : 'border-line-border focus:border-brand-ink'
        )}
        {...rest}
      />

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
