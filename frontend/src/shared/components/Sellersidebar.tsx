import { useId } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '../utils/cn';
import { SidebarBusinesses } from './SidebarBusinesses';
import type { SidebarBusiness } from './SidebarBusinesses';
import { SidebarUser } from './SidebarUser';

// Kept here so the existing imports of this type keep working
export type { SidebarBusiness } from './SidebarBusinesses';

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
      <SidebarBusinesses negocios={negocios} negocioActivoId={negocioActivoId} onSelectNegocio={onSelectNegocio} />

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

      {/* User: pushed to the bottom by mt-auto (same block as the administrator's) */}
      <SidebarUser nombre={nombreUsuario} onLogout={onLogout} />
    </aside>
  );
}

export default SellerSidebar;