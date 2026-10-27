import { Link, NavLink } from 'react-router-dom';
import { Logo } from './Logo';
import { buttonClasses } from '../utils/buttonClasses';
import { cn } from '../utils/cn';

interface NavItem {
  label: string;
  to: string;
}

interface NavbarProps {
  links?: NavItem[];
  loginTo?: string;
  loginLabel?: string;
}

// Enlaces de la barra del diseño. Las rutas son provisionales: ajústalas a las reales.
const defaultLinks: NavItem[] = [
  { label: 'Negocios', to: '/negocios' },
  { label: 'Cómo funciona', to: '/como-funciona' },
  { label: 'Para comerciantes', to: '/comerciantes' }
];

export function Navbar({ links = defaultLinks, loginTo = '/login', loginLabel = 'Ingresar' }: NavbarProps) {
  return (
    <header className="bg-brand-night">
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex h-[85px] max-w-[1440px] items-center justify-between px-6 md:px-14"
      >
        <Link to="/" aria-label="Pulso, ir al inicio">
          <Logo tone="light" />
        </Link>

        <div className="flex items-center gap-8">
          {/* En móvil se ocultan los enlaces y solo queda el botón de ingresar */}
          <ul className="hidden items-center gap-6 md:flex">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }: { isActive: boolean }) =>
                    cn('text-sm font-medium transition-colors', isActive ? 'text-brand-accent' : 'text-soft hover:text-brand-accent')
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <Link to={loginTo} className={buttonClasses({ variant: 'outlineDark' })}>
            {loginLabel}
          </Link>
        </div>
      </nav>
    </header>
  );
}
