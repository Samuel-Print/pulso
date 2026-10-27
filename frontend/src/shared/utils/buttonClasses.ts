import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outlineDark';
export type ButtonSize = 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  // Botón oscuro principal (ej. "Ingresar" en fondo claro)
  primary: 'bg-brand-ink text-on-dark hover:bg-brand-panel-2',
  // Botón blanco con borde
  secondary: 'bg-surface-white text-brand-ink border border-line-border hover:bg-surface-chip',
  // Botón con el color de acento (rosa)
  accent: 'bg-brand-accent text-brand-ink hover:bg-brand-accent-hover',
  // Botón con borde para fondos oscuros (ej. "Ingresar" en la barra de navegación)
 outlineDark: 'border border-line-dark-2 bg-transparent text-on-dark hover:border-brand-accent hover:text-brand-accent'
};

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-6 text-base'
};

interface ButtonClassOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

// Devuelve las clases de un botón. Se usa en <Button> y también en los <Link> que
// deben verse como botón, para que ambos queden idénticos.
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className
}: ButtonClassOptions = {}): string {
  return cn(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
    // Estado deshabilitado: gris, como en el diseño
    'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-chip disabled:text-mute',
    variants[variant],
    sizes[size],
    fullWidth && 'w-full',
    className
  );
}
