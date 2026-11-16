import { Link, NavLink } from 'react-router-dom';
import { Logo } from './Logo';
import { buttonClasses } from '../utils/buttonClasses';
import { cn } from '../utils/cn';

// A single link of the navigation bar
interface NavItem {
  label: string; // Text shown to the user
  to: string; // Route the link points to
}

interface NavbarProps {
  // Links shown in the center/right of the bar. Falls back to defaultLinks
  links?: NavItem[];
  // Route of the login button
  loginTo?: string;
  // Text of the login button
  loginLabel?: string;
}

// Links of the bar, as shown in the design. The routes are provisional: adjust them to the real ones.
const defaultLinks: NavItem[] = [
  { label: 'Negocios', to: '/descubrir' },
  { label: 'Cómo funciona', to: '/como-funciona' },
  { label: 'Para comerciantes', to: '/comerciantes' }
];

// Top navigation bar: logo on the left, links and login button on the right.
// Every prop is optional, so <Navbar /> works as is and can still be customized
export function Navbar({ links = defaultLinks, loginTo = '/login', loginLabel = 'Ingresar' }: NavbarProps) {
  return (
    <header className="bg-brand-night italic">
      {/* Fixed height of 85px, content centered and limited to 1440px on very wide screens */}
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex h-[85px] max-w-[1440px] items-center justify-between px-6 md:px-14"
      >
        {/* Logo: clicking it takes the user back to the home page */}
        <Link to="/" aria-label="Pulso, ir al inicio">
          <Logo tone="light" />
        </Link>

        <div className="flex items-center gap-8">
          {/* On mobile the links are hidden and only the login button remains */}
          <ul className="hidden items-center gap-6 md:flex">
            {links.map((link) => (
              <li key={link.to}>
                {/* NavLink knows which route is active: the current page is highlighted with the accent color */}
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

          {/* Login button: a Link (not a <button>) because it navigates, styled like the outlined dark button */}
          <Link to={loginTo} className={buttonClasses({ variant: 'outlineDark' })}>
            {loginLabel}
          </Link>
        </div>
      </nav>
    </header>
  );
}