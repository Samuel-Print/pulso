import { cn } from '../utils/cn';
import { ArrowRightIcon } from './icons';

interface PaginationProps {
  // Current page (starts at 1)
  page: number;
  pageSize: number;
  // Total number of items (all pages together)
  total: number;
  onPageChange: (page: number) => void;
  // Name of the items for the summary: ['cuenta', 'cuentas']
  itemLabel: [singular: string, plural: string];
}

// Pagination footer: "Mostrando 1–8 de 20 cuentas" and the previous / next arrows.
// The arrows only appear when there is more than one page. Same look as the Explore list
export function Pagination({ page, pageSize, total, onPageChange, itemLabel }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-mute" aria-live="polite">
        {total === 0 ? 'Sin resultados' : `Mostrando ${first}–${last} de ${total} ${total === 1 ? itemLabel[0] : itemLabel[1]}`}
      </p>

      {totalPages > 1 && (
        <nav aria-label="Paginación" className="flex items-center gap-3">
          <PageArrow direction="prev" disabled={page <= 1} onClick={() => onPageChange(page - 1)} />
          <span className="font-mono text-xs text-mute">
            Página {page} de {totalPages}
          </span>
          <PageArrow direction="next" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} />
        </nav>
      )}
    </div>
  );
}

// Round arrow button of the pagination
function PageArrow({
  direction,
  disabled,
  onClick
}: {
  direction: 'prev' | 'next';
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 'prev' ? 'Página anterior' : 'Página siguiente'}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-full border border-line-border bg-surface-white text-brand-ink transition-colors',
        'hover:bg-surface-chip disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-white',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent'
      )}
    >
      <ArrowRightIcon className={cn('size-4', direction === 'prev' && 'rotate-180')} />
    </button>
  );
}