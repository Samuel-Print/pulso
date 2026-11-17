import { useId } from 'react';
import { NavLink } from 'react-router-dom';
import { BUSINESS_STATUS_OPTIONS, BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import type { BusinessStatus } from '../../establishments/types';
import { cn } from '../utils/cn';

// Text of each status (same codes the API stores and the establishment form uses)
const statusLabel = (status: BusinessStatus) =>
  BUSINESS_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;

// Menu entries. TODO: adjust the paths to the ones defined in AppRoutes
const NAV_ITEMS = [
  { to: '/mi-pulso', label: 'Mi pulso' },
  { to: '/mis-negocios', label: 'Mis negocios' },
  { to: '/catalogo', label: 'Catálogo con IA' },
  { to: '/canales-de-venta', label: 'Canales de venta' },
  { to: '/explorar', label: 'Explorar negocios' },
  { to: '/mi-cuenta', label: 'Mi cuenta' },
  { to: '/ayuda', label: 'Ayuda' },
];

// Business shown in the "Mis negocios hoy" cards
export interface SidebarBusiness {
  id: string;
  nombre: string;
  estado: BusinessStatus;
}

interface Props {
  // Businesses of the signed-in seller
  negocios: SidebarBusiness[];
  // Id of the business currently selected (it gets the pink border)
  negocioActivoId?: string;
  onSelectNegocio?: (id: string) => void;
  // Full name of the signed-in user (shown at the bottom, with its initials in the avatar)
  nombreUsuario: string;
  onLogout: () => void;
  className?: string;
}

// "Marta Londoño" -> "ML": first letter of the first two words
const iniciales = (nombre: string) =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toUpperCase() ?? '')
    .join('');

// Small uppercase label that titles each section of the sidebar
const sectionLabel = 'mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-soft-2';

// Side menu for a signed-in seller: logo, today's businesses, navigation and user.
// It only draws what it receives; the data and the actions come from the parent layout
export function SellerSidebar({
  negocios,
  negocioActivoId,
  onSelectNegocio,
  nombreUsuario,
  onLogout,
  className,
}: Props) {
  const negociosId = useId();
  const gestionarId = useId();

  return (
    <aside
      aria-label="Menú del comerciante"
      className={cn('flex h-full w-68 max-w-[85vw] shrink-0 flex-col bg-brand-night px-5 py-6 text-on-dark', className)}
    >
      {/* Logo */}
      <div className="mb-8 flex items-center gap-2.5 font-display text-[26px] font-bold">
        <svg width="30" height="20" viewBox="0 0 34 22" fill="none" aria-hidden="true" className="text-brand-accent">
          <path
            d="M1 11h8l3-8 5 16 4-12 2 4h10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        pulso
      </div>

      {/* Today's businesses */}
      <section aria-labelledby={negociosId}>
        <h2 id={negociosId} className={sectionLabel}>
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

      {/* Navigation */}
      <nav aria-labelledby={gestionarId} className="mt-8">
        <h2 id={gestionarId} className={sectionLabel}>
          Gestionar
        </h2>

        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              {/* NavLink adds the active style by itself when the URL matches */}
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'block rounded-xl px-3.5 py-2.5 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                    isActive
                      ? 'bg-brand-accent font-semibold text-brand-ink'
                      : 'text-soft hover:bg-brand-panel hover:text-on-dark'
                  )
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* User: pushed to the bottom by mt-auto */}
      <div className="mt-auto flex items-center gap-3 pt-6">
        <span
          aria-hidden="true"
          className="flex size-10.5 shrink-0 items-center justify-center rounded-full bg-brand-accent text-sm font-bold text-brand-ink"
        >
          {iniciales(nombreUsuario)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-on-dark">{nombreUsuario}</p>
          <button
            type="button"
            onClick={onLogout}
            className="text-xs text-soft-2 transition-colors hover:text-on-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
          >
            Salir
          </button>
        </div>
      </div>
    </aside>
  );
}

export default SellerSidebar;