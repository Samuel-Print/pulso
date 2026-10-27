import { cn } from '../utils/cn';

interface LogoProps {
  // "light": texto claro, para fondos oscuros. "dark": texto oscuro, para fondos claros
  tone?: 'light' | 'dark';
  className?: string;
}

// Logo de PULSO. El ícono es una aproximación; se puede reemplazar por el SVG oficial
// exportado de Figma (capa "icon/pulso").
export function Logo({ tone = 'light', className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        width="34"
        height="24"
        viewBox="0 0 34 24"
        fill="none"
        aria-hidden="true"
        className="text-brand-accent"
      >
        <path
          d="M1.5 13h8l3-10 5 19 4-13 2 4h9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          'font-display text-[22px] font-extrabold',
          tone === 'light' ? 'text-on-dark' : 'text-brand-ink'
        )}
      >
        pulso
      </span>
    </span>
  );
}
