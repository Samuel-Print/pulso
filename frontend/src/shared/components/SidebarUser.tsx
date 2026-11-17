interface SidebarUserProps {
  // Full name of the signed-in user
  nombre: string;
  onLogout: () => void;
}

// "Marta Londoño" -> "ML": first letter of the first two words
const iniciales = (nombre: string) =>
  nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toUpperCase() ?? '')
    .join('');

// User block at the bottom of the sidebar. Seller and administrator share it, so both look identical.
// A long name breaks into up to two lines instead of being cut with "…".
// It is sticky: when the menu is longer than the screen, the user stays visible at the bottom while the rest scrolls
export function SidebarUser({ nombre, onLogout }: SidebarUserProps) {
  return (
    <div className="sticky -bottom-6 -mx-5 -mb-6 mt-auto flex items-center gap-3 bg-brand-night px-5 pt-4 pb-6">
      <span
        aria-hidden="true"
        className="flex size-10.5 shrink-0 items-center justify-center rounded-full bg-brand-accent text-sm font-bold text-brand-ink"
      >
        {iniciales(nombre)}
      </span>
      <div className="min-w-0 flex-1">
        <p title={nombre} className="line-clamp-2 text-sm leading-snug font-semibold break-words text-on-dark">
          {nombre}
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="mt-0.5 text-xs text-soft-2 transition-colors hover:text-on-dark hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          Salir
        </button>
      </div>
    </div>
  );
}

export default SidebarUser;