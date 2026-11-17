import { useId } from 'react';
import { BUSINESS_STATUS_OPTIONS, BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import type { BusinessStatus } from '../../establishments/types';
import { cn } from '../utils/cn';

// Text of each status (same codes the API stores and the establishment form uses)
const statusLabel = (status: BusinessStatus) =>
  BUSINESS_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;

// Business shown in the "Mis negocios hoy" cards
export interface SidebarBusiness {
  id: string;
  nombre: string;
  estado: BusinessStatus;
}

interface SidebarBusinessesProps {
  negocios: SidebarBusiness[];
  // Id of the business currently selected (it gets the pink border)
  negocioActivoId?: string;
  onSelectNegocio?: (id: string) => void;
}

// "Mis negocios hoy": one card per business of the signed-in user. Seller and administrator share it
export function SidebarBusinesses({ negocios, negocioActivoId, onSelectNegocio }: SidebarBusinessesProps) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-soft-2">
        Mis negocios hoy
      </h2>

      {negocios.length === 0 ? (
        <p className="text-sm text-soft-2">Aún no registras negocios.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {negocios.map((negocio) => {
            const activo = negocio.id === negocioActivoId;
            const dot = BUSINESS_STATUS_STYLES[negocio.estado].dot;

            return (
              <li key={negocio.id}>
                <button
                  type="button"
                  onClick={() => onSelectNegocio?.(negocio.id)}
                  aria-current={activo ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border bg-brand-panel px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                    activo ? 'border-brand-accent bg-brand-panel-2' : 'border-brand-line-dark hover:border-line-dark-2'
                  )}
                >
                  {/* Status dot (decorative: the status text next to it says the same) */}
                  <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', dot)} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-on-dark">{negocio.nombre}</span>
                    <span className="block truncate text-xs text-soft-2">{statusLabel(negocio.estado)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default SidebarBusinesses;