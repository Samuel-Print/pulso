import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

interface Props {
  children: ReactNode;
}

// Structure of the password recovery screens.
// Desktop: dark panel on the left and the recovery card centered on the right.
// Mobile: compact dark header with a back button, and the form below.
export default function RecoveryLayout({ children }: Props) {
  return (
    // Mobile: single column (flex). Desktop (lg): two columns, the dark panel is narrower than the form side
    <div className="flex min-h-screen flex-col italic text-brand-ink lg:grid lg:grid-cols-[0.63fr_1fr]">
      {/* ---------- Mobile: compact header (hidden on desktop) ---------- */}
      <header className="flex items-center gap-3 bg-brand-night px-4 py-3.5 text-on-dark lg:hidden">
        <Link
          to="/login"
          aria-label="Volver a ingresar"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-white text-brand-ink transition-opacity hover:opacity-80"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M19 12H5m0 0 6-6m-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <BrandMark className="text-2xl" />
      </header>

      {/* ---------- Desktop: dark panel (hidden on mobile) ---------- */}
      <aside className="hidden flex-col justify-between bg-brand-night text-on-dark lg:flex lg:px-12 lg:pt-11 lg:pb-20">
        <BrandMark className="text-3xl" />

        {/* Panel message, pushed to the bottom by justify-between */}
        <div className="max-w-110">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-soft-2">Recuperar acceso</p>
          <h1 className="mb-5 text-5xl leading-[0.98] font-semibold tracking-tighter xl:text-6xl">
            Te ayudamos a volver a tu panel
          </h1>
          <p className="text-lg leading-relaxed text-soft">
            Te enviaremos un código de verificación al correo con el que te registraste.
          </p>
        </div>
      </aside>

      {/* ---------- Form side ---------- */}
      {/* On desktop the card is vertically centered; on mobile it starts right below the header */}
      <main className="flex flex-1 items-start justify-center bg-surface-paper px-6 py-8 lg:items-center lg:py-10">
        {children}
      </main>
    </div>
  );
}