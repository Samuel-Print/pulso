import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  // Botones de la parte inferior (ej. Cancelar y Confirmar)
  footer?: ReactNode;
}

// Ventana emergente basada en el elemento nativo <dialog>, que ya maneja
// el foco, la tecla Escape y el fondo oscuro.
export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Abre o cierra el <dialog> según la propiedad "open"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Se dispara al presionar Escape o al cerrar el diálogo
      onClose={onClose}
      // Clic en el fondo oscuro (el objetivo del clic es el propio <dialog>)
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl bg-surface-white p-0 text-body shadow-xl backdrop:bg-brand-night/60"
    >
      <div className="flex flex-col gap-4 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-xl font-bold text-brand-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-m-1 rounded-full p-1 leading-none text-mute hover:text-brand-ink"
          >
            ✕
          </button>
        </div>

        <div>{children}</div>

        {footer && <div className="flex justify-end gap-3">{footer}</div>}
      </div>
    </dialog>
  );
}
