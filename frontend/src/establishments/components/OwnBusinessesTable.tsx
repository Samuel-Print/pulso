import { Link } from 'react-router-dom';
import { getStatusLabel } from '../../map/constants';
import { Switch } from '../../shared/components/Switch';
import { cn } from '../../shared/utils/cn';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, ZONE_OPTIONS } from '../constants';
import type { OwnBusiness } from '../types';

interface OwnBusinessesTableProps {
  businesses: OwnBusiness[];
  // Id of the business whose switch is waiting for the server (its switch is locked)
  pendingId: string | null;
  // The switch was pressed: the page decides whether to ask for confirmation first
  onToggle: (business: OwnBusiness, enabled: boolean) => void;
  // Text shown when there are no rows (e.g. "no results for this search")
  emptyMessage: string;
}

const COLUMNS = ['Negocio', 'Categoría', 'Zona', 'Atención', 'Estado del negocio', 'Acciones'];

// Small outlined button of the "Acciones" column (shared by "Ver" and "Editar")
const actionButton = cn(
  'inline-flex h-9 items-center justify-center rounded-full border border-line-border bg-surface-white px-4',
  'text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent'
);

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? value;

// Listing of the seller's businesses. Disabled ones stay in the list, with muted text,
// because the seller must be able to enable them again
export function OwnBusinessesTable({ businesses, pendingId, onToggle, emptyMessage }: OwnBusinessesTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line-default bg-surface-white shadow-sm">
      {/* The table keeps its width and scrolls inside this box, so the page never scrolls sideways */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-215 border-collapse text-left">
          <caption className="sr-only">Mis negocios</caption>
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
                const { _id, nombre, categoria, zona, estadoAtencion, estadoNegocio, activo } = business;
                const styles = BUSINESS_STATUS_STYLES[estadoNegocio];
                const muted = !activo;

                return (
                  <tr
                    key={_id}
                    className={cn(
                      'border-t border-line-subtle text-sm first:border-t-0',
                      muted ? 'bg-surface-paper text-mute' : 'text-body'
                    )}
                  >
                    <th scope="row" className="py-4 pl-6 pr-5 text-left font-normal">
                      <div className="flex items-center gap-3">
                        <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', styles.dot)} />
                        <p
                          className={cn(
                            'min-w-0 truncate font-display text-base font-bold',
                            muted ? 'text-mute' : 'text-brand-ink'
                          )}
                        >
                          {nombre}
                        </p>
                      </div>
                    </th>

                    <td className="px-5 py-4">{categoria || '—'}</td>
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
                      <div className="flex items-center gap-2">
                        <Link to={`/mis-negocios/${_id}`} aria-label={`Ver ${nombre}`} className={actionButton}>
                          Ver
                        </Link>
                        <Link to={`/mis-negocios/${_id}/editar`} aria-label={`Editar ${nombre}`} className={actionButton}>
                          Editar
                        </Link>

                        <Switch
                          checked={activo}
                          onChange={(enabled) => onToggle(business, enabled)}
                          disabled={pendingId === _id}
                          label={`${activo ? 'Deshabilitar' : 'Habilitar'} ${nombre}`}
                          className="ml-1"
                        />
                        <span className="w-20 text-xs text-mute" aria-live="polite">
                          {activo ? 'Habilitado' : 'Deshabilitado'}
                        </span>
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
