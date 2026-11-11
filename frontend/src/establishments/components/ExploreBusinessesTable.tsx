import { formatUpdated } from '../../map/utils';
import { getStatusLabel } from '../../map/constants';
import { cn } from '../../shared/utils/cn';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, ZONE_OPTIONS } from '../constants';
import type { ExploreBusiness } from '../types';

interface ExploreBusinessesTableProps {
  businesses: ExploreBusiness[];
  // The "Ver" button was pressed: the page goes to the read-only detail
  onView: (business: ExploreBusiness) => void;
  // Text shown when there are no rows
  emptyMessage: string;
}

const COLUMNS = ['Negocio', 'Categoría', 'Zona', 'Atención', 'Estado del negocio', 'Actualizado'];

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? value;

// "hace 12 min", "hace 3 h"... or "—" when the date is missing or broken
function updatedText(iso: string | null): string {
  if (!iso) return '—';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '—';
  return formatUpdated(Math.max(0, Math.round((Date.now() - time) / 60000)));
}

// Read-only list of the businesses of the platform: the only action is "Ver"
export function ExploreBusinessesTable({ businesses, onView, emptyMessage }: ExploreBusinessesTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line-default bg-surface-white shadow-sm">
      {/* The table keeps its width and scrolls inside this box, so the page never scrolls sideways */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-215 border-collapse text-left">
          <caption className="sr-only">Negocios de Pereira ordenados por última actualización</caption>
          <thead>
            <tr className="bg-surface-chip">
              {COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-5 py-3.5 font-mono text-[10px] font-normal uppercase tracking-[0.15em] text-mute first:pl-6 last:pr-6"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {businesses.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-6 py-12 text-center text-sm text-mute">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              businesses.map((business) => {
                const { id, nombre, propietario, categoria, zona, estadoAtencion, estadoNegocio, actualizadaEn } =
                  business;
                const styles = BUSINESS_STATUS_STYLES[estadoNegocio];

                return (
                  <tr key={id} className="border-t border-line-subtle text-sm text-body first:border-t-0">
                    <th scope="row" className="py-4 pl-6 pr-5 text-left font-normal">
                      <div className="flex items-start gap-3">
                        <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', styles.dot)} />
                        <div className="min-w-0">
                          <p className="truncate font-display text-base font-bold text-brand-ink">{nombre}</p>
                          {propietario && <p className="truncate text-xs text-mute">{propietario}</p>}
                        </div>
                      </div>
                    </th>

                    <td className="px-5 py-4">{categoria?.nombre || '—'}</td>
                    <td className="px-5 py-4">{labelOf(ZONE_OPTIONS, zona)}</td>
                    <td className="px-5 py-4">{labelOf(ATTENTION_STATUS_OPTIONS, estadoAtencion)}</td>

                    <td className="px-5 py-4">
                      <span
                        className={cn(
                          'inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-brand-ink',
                          styles.tint
                        )}
                      >
                        {getStatusLabel(estadoNegocio)}
                      </span>
                    </td>

                    <td className="py-4 pl-5 pr-6">
                      <div className="flex items-center justify-between gap-3">
                        <span className="whitespace-nowrap font-mono text-[11px] text-mute">
                          {updatedText(actualizadaEn)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onView(business)}
                          aria-label={`Ver ${nombre}`}
                          className={cn(
                            'inline-flex h-9 items-center justify-center rounded-full border border-line-border bg-surface-white px-4',
                            'text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip',
                            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent cursor-pointer'
                          )}
                        >
                          Ver
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
