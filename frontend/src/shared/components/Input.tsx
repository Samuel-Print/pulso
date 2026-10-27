import { useId, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  // Mensaje de error: pinta el borde en vino y reemplaza a la ayuda
  error?: string;
  // Texto de ayuda debajo del campo
  hint?: string;
}

// Campo de texto con etiqueta. Si type="password", agrega el botón Mostrar/Ocultar.
// El className se aplica al contenedor, no al <input>.
export function Input({ label, error, hint, id, type = 'text', className, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const message = error ?? hint;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="text-sm font-semibold text-body">
        {label}
      </label>

      <div className="relative">
        <input
          id={inputId}
          type={isPassword && showPassword ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            'h-12 w-full rounded-xl border bg-surface-white px-4 text-base text-brand-ink',
            'outline-none transition-colors placeholder:text-placeholder',
            error ? 'border-brand-borgona' : 'border-line-border focus:border-brand-ink',
            isPassword && 'pr-24'
          )}
          {...rest}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-4 text-sm font-medium text-body hover:text-brand-ink"
          >
            {showPassword ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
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
