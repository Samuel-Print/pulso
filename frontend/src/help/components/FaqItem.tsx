import type { HelpFaq } from '../constants';
import { CloseIcon, PlusIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';

interface Props {
  faq: HelpFaq;
  open: boolean;
  onToggle: (id: string) => void;
}

// Pregunta frecuente desplegable: cerrada muestra "+", abierta muestra "x" y el borde oscuro
export function FaqItem({ faq, open, onToggle }: Props) {
  const panelId = `faq-panel-${faq.id}`;
  const buttonId = `faq-button-${faq.id}`;

  return (
    <li
      className={cn(
        'rounded-2xl border bg-surface-white transition-colors',
        open ? 'border-brand-ink ring-1 ring-brand-ink' : 'border-line-default'
      )}
    >
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => onToggle(faq.id)}
          className="flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-[15px] font-semibold text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          {faq.question}
          {open ? <CloseIcon className="size-4 shrink-0" /> : <PlusIcon className="size-4 shrink-0" />}
        </button>
      </h3>

      {open && (
        <div id={panelId} role="region" aria-labelledby={buttonId} className="px-5 pb-5 text-sm text-body">
          {faq.answer}
        </div>
      )}
    </li>
  );
}
