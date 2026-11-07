import { NavLink } from 'react-router-dom';
import { cn } from '../utils/cn';

// Menu entries of the administrator panel (paths are the ones declared in AppRoutes)
const NAV_ITEMS = [
  { to: '/admin/estadisticas', label: 'Estadísticas' },
  { to: '/admin/cuentas', label: 'Cuentas' },
  { to: '/admin/negocios', label: 'Negocios' },
  { to: '/admin/mis-negocios', label: 'Mis negocios' },
  { to: '/admin/catalogo', label: 'Catálogo con IA' },
  { to: '/admin/canales-de-venta', label: 'Canales de venta' },
  { to: '/admin/mi-cuenta', label: 'Mi cuenta' },
  { to: '/admin/ayuda', label: 'Ayuda' }
];

interface Props {
  // Full name of the signed-in administrator (shown at the bottom, with its initials in the avatar)
  nombreUsuario: string;
  onLogout: () => void;
  className?: string;
}

// "Admin Pulso" -> "AP": first letter of the first two words
const iniciales = (nombre: string) =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toUpperCase() ?? '')
    .join('');

// Side menu for a signed-in administrator: logo, role tag, navigation and user.
// It only draws what it receives; the data and the actions come from the parent layout
export function AdminSidebar({ nombreUsuario, onLogout, className }: Props) {
  return (
    <aside
      aria-label="Menú del administrador"
      className={cn('flex h-full w-72 shrink-0 flex-col gap-1.5 bg-brand-night px-5 py-5.5 text-on-dark', className)}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 font-display text-[28px] leading-[normal] font-bold tracking-[-0.03em] text-surface-white">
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

      {/* Role tag */}
      <span className="self-start rounded-full bg-brand-panel-2 px-2.5 py-1 font-mono text-[10.5px] leading-[normal] tracking-[0.08em] text-brand-accent">
        ADMINISTRADOR
      </span>

      {/* Navigation. mt-6 plus the sidebar gap leave the 30px between the role tag and the menu label */}
      <nav aria-labelledby="admin-sidebar-administrar" className="mt-6 flex flex-col gap-1.5">
        <h2
          id="admin-sidebar-administrar"
          className="font-mono text-[11px] leading-[normal] uppercase tracking-[0.08em] text-mute"
        >
          Administrar
        </h2>

        <ul className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              {/* NavLink adds the active style by itself when the URL matches */}
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center rounded-xl px-3.5 py-3 text-[15px] leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                    isActive
                      ? 'bg-brand-accent font-semibold text-brand-ink'
                      : 'font-medium text-soft hover:bg-brand-panel hover:text-on-dark'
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
      <div className="mt-auto flex items-center gap-3 py-3">
        <span
          aria-hidden="true"
          className="flex size-10.5 shrink-0 items-center justify-center rounded-full bg-brand-accent font-display text-[15px] leading-[normal] font-bold text-brand-ink"
        >
          {iniciales(nombreUsuario)}
        </span>
        <div className="flex min-w-0 flex-col gap-px">
          <p className="truncate text-[14.5px] leading-[normal] font-semibold text-surface-white">{nombreUsuario}</p>
          <button
            type="button"
            onClick={onLogout}
            className="self-start text-[12.5px] leading-[normal] text-soft-2 transition-colors hover:text-on-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
          >
            Salir
          </button>
        </div>
      </div>
    </aside>
  );
}

export default AdminSidebar;
