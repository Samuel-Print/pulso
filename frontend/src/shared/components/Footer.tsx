import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-surface-dark-3 bg-brand-night italic">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-3 px-6 py-10 text-center md:flex-row md:justify-between md:px-14 md:text-left">
        <Logo tone="light" />

        <p className="text-sm text-soft-2 xl:whitespace-nowrap font-light">
          Proyecto formativo · Ingeniería de Software · CIAF, Pereira · {year}
        </p>

        <nav
          aria-label="Enlaces del pie de página"
          className="flex flex-wrap justify-center gap-x-[22px] gap-y-1 font-light"
        >
          <Link to="/preguntas-frecuentes" className="text-sm text-soft transition-colors hover:text-brand-accent">
            Preguntas frecuentes
          </Link>
          <Link to="/terminos" className="text-sm text-soft transition-colors hover:text-brand-accent">
            Términos y condiciones
          </Link>
          <Link to="/tratamiento-de-datos" className="text-sm text-soft transition-colors hover:text-brand-accent">
            Tratamiento de datos
          </Link>
        </nav>
      </div>
    </footer>
  );
}