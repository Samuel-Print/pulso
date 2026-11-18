import { getStatusLabel } from '../../map/constants';
import { cn } from '../../shared/utils/cn';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, ZONE_OPTIONS } from '../constants';
import { labelOf, updatedText } from '../exploreFormat';
import type { ExploreBusiness } from '../types';

interface ExploreBusinessesCardsProps {
  businesses: ExploreBusiness[];
  // The "Ver" button was pressed: the page goes to the read-only detail
  onView: (business: ExploreBusiness) => void;
  // Text shown when there are no cards
  emptyMessage: string;
}

// Same data as the table, drawn as one card per business
export function ExploreBusinessesCards({ businesses, onView, emptyMessage }: ExploreBusinessesCardsProps) {
  if (businesses.length === 0) {
    return (
      <div className="rounded-2xl border border-line-default bg-surface-white px-6 py-12 text-center text-sm text-mute shadow-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {businesses.map((business) => {
        const { id, nombre, propietario, categoria, zona, estadoAtencion, estadoNegocio, actualizadaEn } = business;
        const styles = BUSINESS_STATUS_STYLES[estadoNegocio];

        return (
          <li key={id} className="flex">
            <article className="flex w-full flex-col gap-4 rounded-2xl border border-line-default bg-surface-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-brand-ink',
                    styles.tint
                  )}
                >
                  <span aria-hidden="true" className={cn('size-2 rounded-full', styles.dot)} />
                  {getStatusLabel(estadoNegocio)}
                </span>
                <span className="font-mono text-[11px] whitespace-nowrap text-mute">{updatedText(actualizadaEn)}</span>
              </div>

              <div className="min-w-0">
                <h3 className="font-display text-xl leading-tight font-bold break-words text-brand-ink">{nombre}</h3>
                {propietario && <p className="mt-1 truncate text-sm text-mute">{propietario}</p>}
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div className="min-w-0">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Categoría</dt>
                  <dd className="mt-0.5 truncate text-body">{categoria?.nombre || '—'}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Zona</dt>
                  <dd className="mt-0.5 truncate text-body">{labelOf(ZONE_OPTIONS, zona)}</dd>
                </div>
                <div className="col-span-2 min-w-0">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Atención</dt>
                  <dd className="mt-0.5 truncate text-body">{labelOf(ATTENTION_STATUS_OPTIONS, estadoAtencion)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onView(business)}
                aria-label={`Ver ${nombre}`}
                className={cn(
                  'mt-auto inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-full border border-line-border bg-surface-white px-4',
                  'text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent'
                )}
              >
                Ver
              </button>
            </article>
          </li>
        );
      })}
    </ul>
  );
}