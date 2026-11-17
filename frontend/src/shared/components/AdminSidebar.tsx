import { NavLink } from 'react-router-dom';
import { cn } from '../utils/cn';

// TODO: ajusta las rutas a las definidas en AppRoutes
const NAV_ITEMS = [
  { to: '/mi-pulso', label: 'Mi pulso' },
  { to: '/admin/estadisticas', label: 'Estadísticas' },
  { to: '/admin/cuentas', label: 'Cuentas' },
  { to: '/admin/negocios', label: 'Negocios' },
  { to: '/mis-negocios', label: 'Mis negocios' },
  { to: '/catalogo', label: 'Catálogo con IA' },
  { to: '/canales-de-venta', label: 'Canales de venta' },
  { to: '/mi-cuenta', label: 'Mi cuenta' },
  { to: '/ayuda', label: 'Ayuda' },
];

interface Props {
  // Nombre completo del administrador (se muestra abajo, con sus iniciales en el avatar)
  nombreUsuario: string;
  onLogout: () => void;
  className?: string;
}

// "Paula Restrepo" -> "PR"
const iniciales = (nombre: string) =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toUpperCase() ?? '')
    .join('');

const sectionLabel = 'mb-3 px-3.5 font-mono text-[10px] uppercase tracking-[0.15em] text-soft-2';

// Menú lateral del administrador. Solo dibuja lo que recibe; los datos y acciones vienen del layout.
export function AdminSidebar({ nombreUsuario, onLogout, className }: Props) {
  return (
    <aside
      aria-label="Menú de administración"
      className={cn('flex h-full w-68 shrink-0 flex-col bg-brand-night px-5 py-6 text-on-dark', className)}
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

      {/* Etiqueta de rol */}
      <span className="mb-7 self-start rounded-full border border-brand-line-dark px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em] text-soft">
        Administración
      </span>

      {/* Navegación */}
      <nav aria-labelledby="sidebar-menu">
        <h2 id="sidebar-menu" className={sectionLabel}>
          Menú
        </h2>

        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                    isActive ? 'bg-brand-panel font-semibold text-on-dark' : 'text-soft hover:bg-brand-panel/60 hover:text-on-dark'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn('size-1.5 shrink-0 rounded-full', isActive ? 'bg-brand-accent' : 'bg-soft-2')}
                    />
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Usuario: empujado al fondo con mt-auto */}
      <div className="mt-auto flex items-center gap-3 border-t border-brand-line-dark pt-5">
        <span
          aria-hidden="true"
          className="flex size-10.5 shrink-0 items-center justify-center rounded-full bg-brand-panel-2 text-sm font-bold text-on-dark"
        >
          {iniciales(nombreUsuario)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-on-dark">{nombreUsuario}</p>
          <p className="text-xs text-soft-2">
            <button
              type="button"
              onClick={onLogout}
              className="transition-colors hover:text-on-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
            >
              Salir
            </button>
            {' · Administradora'}
          </p>
        </div>
      </div>
    </aside>
  );
}

export default AdminSidebar;