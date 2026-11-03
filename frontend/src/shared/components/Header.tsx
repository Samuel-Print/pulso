import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { SearchIcon } from './icons';
import { buttonClasses } from '../utils/buttonClasses';
import { cn } from '../utils/cn';

interface HeaderProps {
  // Current text of the search box. The page owns it, so it can filter the list and the map
  searchValue: string;
  onSearchChange: (value: string) => void;
  // Provisional routes: adjust them to the real ones
  faqTo?: string;
  merchantTo?: string;
  className?: string;
}

// Header of the citizen screens: logo, search box, FAQ link and "Soy comerciante" button.
// On mobile the search box moves to a second full-width row
export function Header({
  searchValue,
  onSearchChange,
  faqTo = '/preguntas-frecuentes',
  merchantTo = '/login',
  className
}: HeaderProps) {
  return (
    <header className={cn('bg-brand-night font-sans', className)}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:h-16 md:flex-nowrap md:px-6 md:py-0">
        {/* Logo: takes the user back to the home page */}
        <Link to="/" aria-label="Pulso, ir al inicio" className="order-1">
          <Logo tone="light" />
        </Link>

        {/* Search box (HU-03) */}
        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="relative order-3 w-full md:order-2 md:w-auto md:max-w-110 md:flex-1"
        >
          <label htmlFor="header-search" className="sr-only">
            Buscar por nombre, producto o zona
          </label>
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-soft-2" />
          <input
            id="header-search"
            type="search"
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Busca por nombre, producto o zona…"
            className={cn(
              'h-11 w-full rounded-full border border-brand-line-dark bg-brand-panel pl-11 pr-4',
              'text-sm text-on-dark outline-none transition-colors',
              'placeholder:text-soft-2 focus:border-brand-accent'
            )}
          />
        </form>

        {/* FAQ link (HU-07) and merchant access */}
        <div className="order-2 ml-auto flex items-center gap-6 md:order-3">
          <Link
            to={faqTo}
            className="hidden text-sm font-medium text-soft transition-colors hover:text-brand-accent md:inline"
          >
            Preguntas frecuentes
          </Link>
          <Link to={merchantTo} className={buttonClasses({ variant: 'accent' })}>
            Soy comerciante
          </Link>
        </div>
      </div>
    </header>
  );
}