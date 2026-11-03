import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  // On mobile the header changes depending on the screen being shown
  mode?: 'login' | 'register';
  // "Back" button shown in the mobile header of the register screen
  onBack?: () => void;
}

// Pulso logo: pulse icon + wordmark.
// "not-italic" cancels the italic inherited from the layout root, so the logo is never slanted.
function BrandMark({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 font-display font-bold not-italic ${className}`}>
      {/* Decorative icon: hidden from screen readers because the text next to it carries the meaning */}
      <svg width="34" height="22" viewBox="0 0 34 22" fill="none" aria-hidden="true" className="text-brand-accent">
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
  );
}

// Structure of the access screens.
// Desktop: dark panel on the left and form on the right.
// Mobile: dark header on top and form below.
export default function AuthLayout({ children, mode = 'login', onBack }: Props) {
  const isLogin = mode === 'login';

  return (
    // Mobile: single column (flex). Desktop (lg): two columns, the dark panel is slightly wider
    <div className="flex min-h-screen flex-col italic text-brand-ink lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* ---------- Mobile: header (hidden on desktop) ---------- */}
      {isLogin ? (
        // Login: tall dark hero with label and title. The form panel overlaps its bottom edge
        <header className="bg-brand-night px-6 pt-7 pb-14 text-on-dark lg:hidden">
          <BrandMark className="text-2xl" />
          <p className="mt-14 mb-3 font-mono text-[11px] uppercase tracking-[0.15em] text-soft-2">
            Panel del comerciante
          </p>
          <h1 className="text-[32px] leading-[1.1] font-semibold tracking-tight">
            Entra y dile a Pereira cómo estás hoy
          </h1>
        </header>
      ) : (
        // Register: compact dark bar with a back button and the logo
        <header className="flex items-center gap-3 bg-brand-night px-4 py-3.5 text-on-dark lg:hidden">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-white text-brand-ink transition-opacity hover:opacity-80"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M19 12H5m0 0 6-6m-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <BrandMark className="text-2xl" />
        </header>
      )}

      {/* ---------- Desktop: dark panel (hidden on mobile) ---------- */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-night p-7 text-on-dark lg:flex lg:px-15 lg:py-12">
        <BrandMark className="text-3xl" />

        {/* Heartbeat line: same animation as the landing page (left line → pulse → right line).
            It is purely decorative, so it ignores the mouse and is hidden from screen readers */}
        <div className="pointer-events-none absolute inset-x-0 top-[36%] h-30" aria-hidden="true">
          {/* Line that grows from the left edge toward the pulse */}
          <div className="heartbeat-line-left absolute top-1/2 left-0 -mt-px h-0.5 bg-brand-accent" />

          {/* The pulse itself: the path is drawn progressively by the "beat-path" animation */}
          <svg
            className="absolute top-0 left-[38%] h-30 w-74 text-brand-accent"
            viewBox="0 0 296 120"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              className="beat-path"
              d="M0 60L20 5L58 115L80 60H248L264 30L282 85L296 60"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              pathLength={1}
            />
          </svg>

          {/* Line that appears to the right of the pulse once it has been drawn */}
          <div className="heartbeat-line-right absolute top-1/2 -mt-px h-0.5 bg-brand-accent" />
        </div>

        {/* Panel message (relative keeps it above the decorative line) */}
        <div className="relative max-w-140">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.15em] text-soft-2">Para comerciantes</p>
          <h1 className="mb-6 text-4xl leading-[0.95] font-semibold tracking-tighter lg:text-7xl">
            Avísale a Pereira que <span className="text-brand-accent">sigues aquí.</span>
          </h1>
          <p className="text-lg leading-relaxed text-soft">
            Crea tu cuenta, marca tu pulso y deja que tus clientes te encuentren, aunque tu local siga en recuperación.
          </p>
        </div>
      </aside>

      {/* ---------- Form panel ---------- */}
      <main
        className={`flex flex-1 flex-col bg-surface-paper px-6 pb-8 lg:items-center lg:justify-center lg:rounded-none lg:py-8 ${
          // Login on mobile: the panel climbs over the dark hero and gets rounded top corners.
          // Register on mobile: plain panel below the compact header. Desktop: no overlap
          isLogin ? '-mt-6 rounded-t-[28px] pt-8 lg:mt-0' : 'pt-6'
        }`}
      >
        {/* flex-1 + flex-col lets the mobile bottom link use mt-auto to stick to the bottom */}
        <div className="flex w-full max-w-132 flex-1 flex-col lg:flex-none">{children}</div>
      </main>
    </div>
  );
}