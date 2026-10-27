import type { ReactNode } from 'react';
import { cn } from '../utils/cn';

type MessageVariant = 'success' | 'info' | 'warning' | 'error';

interface MessageProps {
  variant?: MessageVariant;
  title?: string;
  children: ReactNode;
  // Si se pasa, muestra un botón para cerrar el mensaje
  onClose?: () => void;
  className?: string;
}

// Colores tomados de los estados del negocio y del vino de la marca (para errores)
const variants: Record<MessageVariant, string> = {
  success: 'border-status-normal/30 bg-status-normal-tint text-status-normal-dark',
  info: 'border-status-domicilios/30 bg-status-domicilios-tint text-brand-ink',
  warning: 'border-status-parcial/40 bg-status-parcial-tint text-brand-ink',
  error: 'border-brand-borgona/30 bg-surface-accent-soft text-brand-borgona'
};

// Aviso para mostrar resultados de una acción: éxito, información, advertencia o error
export function Message({ variant = 'info', title, children, onClose, className }: MessageProps) {
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border p-4 text-sm', variants[variant], className)}
    >
      <div className="flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar mensaje"
          className="-m-1 rounded-full p-1 leading-none hover:opacity-70"
        >
          ✕
        </button>
      )}
    </div>
  );
}
