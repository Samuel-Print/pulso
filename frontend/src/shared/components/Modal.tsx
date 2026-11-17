import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

// "default": the original look. "confirm": large rounded card for confirmations
// (big title, no close button; it closes with Cancel, Escape or a click on the dark background)
type ModalVariant = 'default' | 'confirm';

// Classes of each variant, kept together so the markup below stays readable.
// "footer" is the extra space above the buttons: in "confirm" the gap between the title and the text
// is small, so the buttons get their own margin to stay well separated from the text
const VARIANTS: Record<ModalVariant, { dialog: string; content: string; title: string; footer: string; showClose: boolean }> = {
  default: {
    dialog: 'max-w-lg rounded-2xl',
    content: 'gap-4 p-6',
    title: 'text-xl font-semibold text-brand-ink',
    footer: '',
    showClose: true
  },
  confirm: {
    dialog: 'max-w-[460px] rounded-[28px]',
    content: 'gap-2 p-8',
    title: 'font-display text-[26px] leading-[1.15] font-semibold tracking-tight text-brand-ink',
    footer: 'mt-5',
    showClose: false
  }
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  // Botones de la parte inferior (ej. Cancelar y Confirmar)
  footer?: ReactNode;
  // Visual style of the modal. Defaults to the original one
  variant?: ModalVariant;
}

// Ventana emergente basada en el elemento nativo <dialog>, que ya maneja
// el foco, la tecla Escape y el fondo oscuro.
export function Modal({ open, onClose, title, children, footer, variant = 'default' }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const styles = VARIANTS[variant];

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
      className={`m-auto w-[calc(100%-2rem)] bg-surface-white p-0 text-body shadow-xl backdrop:bg-brand-night/60 ${styles.dialog}`}
    >
      <div className={`flex flex-col ${styles.content}`}>
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {styles.showClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="-m-1 rounded-full p-1 leading-none text-mute hover:text-brand-ink"
            >
              ✕
            </button>
          )}
        </div>

        <div>{children}</div>

        {footer && <div className={`flex justify-end gap-3 ${styles.footer}`}>{footer}</div>}
      </div>
    </dialog>
  );
}