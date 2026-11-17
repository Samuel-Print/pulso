import { useEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonClasses } from '../shared/utils/buttonClasses';
import type { BusinessStatus } from '../establishments/types';
import {
  getRecentEstablishments,
  type ApiRecentEstablishment
} from '../establishments/services/recentEstablishmentsService';
import { formatUpdated } from '../map/utils';



type Status = 'normal' | 'parcial' | 'domicilios' | 'recuperacion' | 'cerrado';

// Defines the visual configuration for each business status.
const STATUS: Record<Status, { label: string; color: string; tint: string }> = {
  normal: { label: 'Abierto', color: 'var(--status-normal)', tint: 'var(--status-normal-tint)' },
  parcial: { label: 'Parcial', color: 'var(--status-parcial)', tint: 'var(--status-parcial-tint)' },
  domicilios: { label: 'Solo domicilios', color: 'var(--status-domicilios)', tint: 'var(--status-domicilios-tint)' },
  recuperacion: { label: 'En recuperación', color: 'var(--status-recuperacion)', tint: 'var(--status-recuperacion-tint)' },
  cerrado: { label: 'Cerrado', color: 'var(--status-cerrado)', tint: 'var(--status-cerrado-tint)' }
};

// Defines the order in which business statuses appear in the legend.
const LEGEND: Status[] = ['normal', 'parcial', 'domicilios', 'recuperacion', 'cerrado'];

// Creates a CSS custom property with a typed inline style object.
const cssVar = (name: string, value: string) => ({ [name]: value }) as CSSProperties;

/* ---------- Hero illustration: business status orbits ---------- */

interface Ring {
  size: number; // Ring diameter as a percentage of the panel width.
  className: string;
  dots: { angle: number; status: Status }[];
  accent?: boolean;
}

// Configures the orbit sizes, directions, and business status indicators.
const RINGS: Ring[] = [
  { size: 94, className: 'orbit-cw', dots: [{ angle: -140, status: 'cerrado' }, { angle: 120, status: 'recuperacion' }, { angle: -15, status: 'parcial' }] },
  { size: 74, className: 'orbit-ccw', dots: [{ angle: -100, status: 'normal' }, { angle: -45, status: 'normal' }, { angle: 40, status: 'normal' }, { angle: 75, status: 'domicilios' }] },
  { size: 54, className: 'orbit-cw', accent: true, dots: [{ angle: -150, status: 'domicilios' }, { angle: 160, status: 'parcial' }] },
  { size: 34, className: 'orbit-ccw', dots: [] }
];

// Renders a circular indicator using the color associated with its status.
function Dot({ status, style }: { status: Status; style?: CSSProperties }) {
  return (
    <span
      style={{ ...cssVar('--c', STATUS[status].color), ...style }}
      className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--c) shadow-[0_0_0_6px_color-mix(in_srgb,var(--c)_22%,transparent)]"
    />
  );
}

// Displays a compact business card with its current status and optional update time.
function MiniCard({ name, note, status, time, className }: {
  name: string; note: string; status: Status; time?: string; className: string;
}) {
  const s = STATUS[status];
  return (
    <div className={`absolute w-[44%] rounded-xl bg-surface-white p-3 shadow-lg ${className}`}>
      <p className="text-[13px] font-bold text-brand-ink">{name}</p>
      <p className="mt-0.5 truncate text-[11px] text-mute">{note}</p>
      <div className="mt-2 flex items-center gap-2">
        <span
          style={{ backgroundColor: s.tint }}
          className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-brand-ink"
        >
          {s.label}
        </span>
        {time && <span className="font-mono text-[10px] text-mute">{time}</span>}
      </div>
    </div>
  );
}

// Builds the animated orbit illustration shown beside the hero content.
function PulseOrbit() {
  return (
    <div
      aria-hidden="true"
      className="relative aspect-[404/420] w-full max-w-[540px] justify-self-center rounded-[32px] border border-brand-line-dark bg-brand-panel lg:justify-self-end"
    >
      <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-[32px]">
        {RINGS.map((ring) => (
          <div
            key={ring.size}
            style={{ width: `${ring.size}%` }}
            className={`absolute aspect-square rounded-full border ${ring.className} ${
              ring.accent ? 'border-brand-accent/60' : 'border-brand-line-dark'
            }`}
          >
            {ring.dots.map((d) => {
                // Converts the angle from degrees to radians for circular positioning.
              const rad = (d.angle * Math.PI) / 180;
              return (
                <Dot
                  key={d.angle}
                  status={d.status}
                  style={{ left: `${50 + 50 * Math.cos(rad)}%`, top: `${50 + 50 * Math.sin(rad)}%` }}
                />
              );
            })}
          </div>
        ))}
        <Dot status="recuperacion" style={{ position: 'relative', transform: 'none' }} />
      </div>

      <MiniCard name="Café Tertulia" note="Cocina desde Cuba" status="domicilios" time="hace 12 min" className="left-[6%] top-[8%]" />
      <MiniCard name="Sabores del Eje" note="Hoy en la Circunvalar" status="normal" className="right-[3%] top-[46%]" />
      <MiniCard name="Modas Alba" note="Vende por Instagram" status="recuperacion" className="bottom-[7%] left-[9%]" />
    </div>
  );
}

/* ---------- Decorative heartbeat line ---------- */

// Renders the heartbeat graphic separating the hero from the next section.

function HeartbeatLine() {
  return (
    <div aria-hidden="true" className="relative h-28 w-full">
      {/* Horizontal line before the pulse */}
      <div className="heartbeat-line-left absolute left-0 top-[44px] h-[1.5px] bg-brand-accent/50" />

      {/* Horizontal line after the pulse */}
      <div className="heartbeat-line-right absolute right-0 top-[44px] h-[1.5px] bg-brand-accent/50" />

      {/* Original heartbeat pulse */}
      <svg
        viewBox="0 0 296 112"
        className="absolute left-[38%] top-0 h-full w-[296px] text-brand-accent"
        fill="none"
      >
        <path
          className="beat-path"
          pathLength={1}
          d="M0 44L16 5L44 85L69 44H249L261 21L281 65L296 44"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/* ---------- Section 1: Hero ---------- */

// Introduces PULSO and provides the main navigation actions.
function Hero() {
  return (
    <section className="bg-brand-night text-on-dark italic">
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-6 pb-6 pt-8 md:px-14 lg:grid-cols-2 lg:pt-12">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-brand-line-dark px-3 py-1.5 font-mono text-xs tracking-widest text-soft">
            <span className="size-2 rounded-full bg-status-normal" />
            PEREIRA · EN VIVO
          </p>

          <h1 className="mt-7 font-display text-6xl font-extrabold leading-[0.92] tracking-tight sm:text-7xl lg:text-8xl">
            <span className="block">Pereira</span>
            <span className="block">sigue</span>
            <span className="block text-brand-accent">latiendo.</span>
          </h1>

          <p className="mt-8 max-w-md text-lg leading-relaxed text-soft">
            Mira qué negocios están atendiendo hoy, por qué canal, y pídeles directo.
            Aunque su local siga en recuperación.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/descubrir" className={buttonClasses({ variant: 'accent', size: 'lg' })}>
              Ver qué está abierto hoy
              <span aria-hidden="true">→</span>
            </Link>
            <Link to="/login" className={buttonClasses({ variant: 'outlineDark', size: 'lg' })}>
              Soy comerciante
            </Link>
          </div>

            {/* Explains the meaning of each business status indicator. */}
            <ul className="mt-10 flex flex-wrap gap-x-5 gap-y-3 text-[15px] text-soft">
                {LEGEND.map((key) => (
                    <li key={key} className="inline-flex items-center gap-1.5">
                    <span
                        style={cssVar('--c', STATUS[key].color)}
                        className={`grid size-6 place-items-center rounded-full ${
                        key === 'cerrado' ? '' : 'bg-[color-mix(in_srgb,var(--c)_22%,transparent)]'
                        }`}
                    >
                        <span className={`rounded-full bg-(--c) ${key === 'cerrado' ? 'size-2' : 'size-2.5'}`} />
                    </span>
                    {STATUS[key].label}
                    </li>
                ))}
            </ul>
        </div>

        <PulseOrbit />
      </div>

      <HeartbeatLine />
    </section>
  );
}

/* ---------- Section 2: How It Works ---------- */

// Defines the business statuses displayed in the process demonstration.
const PULSE_OPTIONS: { status: Status; label: string }[] = [
  { status: 'normal', label: 'Funcionando normalmente' },
  { status: 'parcial', label: 'Funcionando parcialmente' },
  { status: 'domicilios', label: 'Solo domicilios' },
  { status: 'recuperacion', label: 'En recuperación' }
];

// Lists the ordering channels illustrated in the third step.
const CHANNELS = [
  { label: 'Escribir por WhatsApp', primary: true },
  { label: 'Pedir en Rappi', primary: false },
  { label: 'Ver su Instagram', primary: false }
];

// Reusable card for presenting an individual step in the process.
function StepCard({ index, title, text, children }: {
  index: string; title: string; text: string; children: ReactNode;
}) {
  return (
    <li className="rounded-[28px] bg-surface-white p-6">
      <span className="font-mono text-[11px] text-mute">{index}</span>
      <h3 className="mt-5 max-w-[14ch] font-display text-2xl font-bold leading-tight tracking-tight text-brand-ink">
        {title}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-mute">{text}</p>
      <div aria-hidden="true" className="mt-6">
        {children}
      </div>
    </li>
  );
}

// Explains how merchants update their status and how customers find and contact them.
function HowItWorks() {
 // Sets the example status highlighted in the demonstration cards.
  const selected: Status = 'domicilios';

  return (
    <section id="como-funciona" className="bg-surface-paper italic">
      <div className="mx-auto max-w-[1440px] px-6 py-20 md:px-14 md:py-24">
        <p className="font-mono text-xs tracking-widest text-mute">CÓMO FUNCIONA</p>
        <h2 className="mt-5 max-w-3xl font-display text-5xl font-extrabold leading-[0.95] tracking-tight text-brand-ink md:text-6xl">
          El negocio avisa. Tú lo ves. Pides directo.
        </h2>

        {/* Each card keeps its own height to preserve the intended layout. */}
        <ol className="mt-14 grid items-start gap-6 md:grid-cols-3">
          {/* Step 1: Shows how a merchant selects a business status. */}
          <StepCard
            index="01"
            title="Marca su pulso en un toque"
            text="Sin formularios largos. El comerciante elige cómo está hoy y listo."
          >
            <ul className="space-y-2">
              {PULSE_OPTIONS.map(({ status, label }) => {
                const isSelected = status === selected;
                return (
                  <li
                    key={status}
                    style={{
                      ...cssVar('--c', STATUS[status].color),
                      ...(isSelected && { backgroundColor: STATUS[status].tint })
                    }}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-[13px] font-semibold text-brand-ink ${
                      isSelected
                        ? 'border-2 border-(--c)'
                        : 'border-(--line-default) bg-surface-white'
                    }`}
                  >
                    <span
                      className={`size-2 rounded-full bg-(--c) ${
                        isSelected ? 'shadow-[0_0_0_4px_color-mix(in_srgb,var(--c)_25%,transparent)]' : ''
                      }`}
                    />
                    {label}
                  </li>
                );
              })}
            </ul>
          </StepCard>

          {/* Step 2: Previews how customers see a business update. */}
          <StepCard
            index="02"
            title="Tú lo ves en vivo"
            text="En el mapa y en la lista, con la hora de su última actualización."
          >
            <div className="rounded-2xl border border-(--line-default) p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  style={{ ...cssVar('--c', STATUS.domicilios.color), backgroundColor: STATUS.domicilios.tint }}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-brand-ink"
                >
                  <span className="size-2 rounded-full bg-(--c)" />
                  {STATUS.domicilios.label}
                </span>
                <span className="font-mono text-[10px] text-mute">hace 12 min</span>
              </div>
              <p className="mt-4 font-display text-xl font-bold text-brand-ink">Café Tertulia</p>
              <p className="mt-1 text-sm text-mute">“Hoy despachando desde Cuba”</p>
            </div>
          </StepCard>

          {/* Step 3: Illustrates the channels customers can use to place orders. */}
          <StepCard
            index="03"
            title="Pides por su canal"
            text="WhatsApp, Instagram, Rappi o su página. Sin intermediarios nuevos."
          >
            <ul className="space-y-2">
              {CHANNELS.map(({ label, primary }) => (
                <li
                  key={label}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-[13px] font-semibold ${
                    primary
                      ? 'border-brand-ink bg-brand-ink text-white'
                      : 'border-(--line-default) bg-surface-white text-brand-ink'
                  }`}
                >
                  {label}
                  <span className={primary ? 'text-brand-accent' : ''}>→</span>
                </li>
              ))}
            </ul>
          </StepCard>
        </ol>
      </div>
    </section>
  );
}

/* ---------- Section 3: For Merchants ---------- */

// Lists the main steps merchants follow to make their businesses discoverable.
const MERCHANT_STEPS = [
  'Dile a Pereira cómo estás hoy: abierto, parcial, solo domicilios o en recuperación.',
  'Sube fotos desde el celular y Pulso IA arma tu mini-tienda. Tú la revisas antes de publicar.',
  'Conecta WhatsApp, Instagram o domicilios y deja que los ciudadanos te encuentren.'
];

// Defines the status options shown in the mobile interface preview.
const PHONE_OPTIONS: { status: Status; label: string }[] = [
  { status: 'normal', label: 'Funcionando normalmente' },
  { status: 'parcial', label: 'Funcionando parcialmente' },
  { status: 'domicilios', label: 'Solo domicilios' },
  { status: 'cerrado', label: 'Cerrado temporalmente' },
  { status: 'recuperacion', label: 'En recuperación' }
];

// Displays a mobile interface mockup for updating a business status.
function PhoneMockup() {
  const selected: Status = 'domicilios';

  return (
    <div
      aria-hidden="true"
      className="flex h-[490px] w-[264px] flex-col rounded-[40px] border-[8px] border-brand-ink bg-surface-paper px-3.5 pb-4 pt-5 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] lg:justify-self-center"
    >
      <p className="font-mono text-[9px] tracking-widest text-mute">MI PULSO</p>
      <p className="mt-2 font-display text-[22px] font-extrabold leading-tight tracking-tight text-brand-ink">
        ¿Cómo estás hoy?
      </p>

      <ul className="mt-4 space-y-2.5">
        {PHONE_OPTIONS.map(({ status, label }) => {
          const isSelected = status === selected;
          return (
            <li
              key={status}
              style={{
                ...cssVar('--c', STATUS[status].color),
                ...(isSelected && { backgroundColor: STATUS[status].tint })
              }}
              className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-[12.5px] font-semibold text-brand-ink ${
                isSelected
                  ? 'border-2 border-(--c)'
                  : 'border-(--line-default) bg-surface-white'
              }`}
            >
              <span
                className={`size-2 shrink-0 rounded-full bg-(--c) ${
                  isSelected ? 'shadow-[0_0_0_4px_color-mix(in_srgb,var(--c)_25%,transparent)]' : ''
                }`}
              />
              {label}
            </li>
          );
        })}
      </ul>

      <div className="mt-auto rounded-full bg-brand-ink py-3 text-center text-[13px] font-semibold text-brand-accent">
        Pereira ya lo sabe
      </div>
    </div>
  );
}

// Presents the benefits of PULSO for local merchants and links to registration.
function ForMerchants() {
  return (
    <section id="comerciantes" className="bg-brand-borgona text-white italic">
      <div className="mx-auto grid max-w-[1440px] items-center gap-14 px-6 py-20 md:px-14 md:py-24 lg:grid-cols-2">
        <div>
          <p className="font-mono text-xs tracking-widest text-white/75">PARA QUIEN VENDE</p>

          <h2 className="mt-5 font-display text-5xl font-extrabold leading-[0.95] tracking-tighter md:text-6xl lg:text-7xl">
            <span className="block">Tu negocio sigue.</span>
            <span className="block">Pereira te encuentra.</span>
          </h2>

          <ol className="mt-10 max-w-md space-y-6">
            {MERCHANT_STEPS.map((text, i) => (
              <li
                key={i}
                className="grid grid-cols-[1.25rem_1fr] gap-x-3 text-[15px] leading-relaxed text-white/90"
              >
                <span className="font-display font-bold text-white">{i + 1}</span>
                <span>{text}</span>
              </li>
            ))}
          </ol>

          <Link
            to="/login"
            className="mt-10 inline-flex items-center gap-2 rounded-full bg-surface-white px-6 py-3.5 text-sm font-semibold text-brand-borgona transition-colors hover:bg-surface-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Registrar mi negocio
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <PhoneMockup />
      </div>
    </section>
  );
}

/* ---------- Section 4: Live Businesses ---------- */

// How many of the newest establishments the section shows.
const LIVE_LIMIT = 4;

// The API sends the database status codes; the landing uses its own visual keys.
const API_TO_LANDING_STATUS: Record<BusinessStatus, Status> = {
  normal: 'normal',
  parcial: 'parcial',
  solo_domicilios: 'domicilios',
  cerrado_temporalmente: 'cerrado',
  en_recuperacion: 'recuperacion'
};

// Shape each card needs, already translated from the API response.
interface LiveBusiness {
  id: string;
  name: string;
  meta: string;
  note: string;
  status: Status;
  time: string;
}

// Minutes elapsed since an ISO date (0 when the date is missing or invalid).
function minutesSince(isoDate: string | null): number {
  if (!isoDate) return 0;
  const time = new Date(isoDate).getTime();
  return Number.isFinite(time) ? Math.max(0, Math.round((Date.now() - time) / 60000)) : 0;
}

// Translates the API shape into the one the cards use.
function toLiveBusiness(item: ApiRecentEstablishment): LiveBusiness {
  return {
    id: item.id,
    name: item.nombre,
    meta: [item.categoria ?? 'Sin categoría', item.barrioSector].filter(Boolean).join(' · '),
    note: item.descripcion,
    status: API_TO_LANDING_STATUS[item.estadoNegocio] ?? 'normal',
    time: formatUpdated(minutesSince(item.actualizadaEn))
  };
}

// Placeholder card shown while the establishments are loading.
function LiveSkeleton() {
  return (
    <li aria-hidden="true" className="animate-pulse rounded-3xl border border-brand-line-dark bg-brand-panel p-5">
      <div className="h-6 w-24 rounded-full bg-brand-line-dark" />
      <div className="mt-5 h-7 w-3/4 rounded bg-brand-line-dark" />
      <div className="mt-3 h-4 w-1/2 rounded bg-brand-line-dark" />
      <div className="mt-6 h-4 w-full rounded bg-brand-line-dark" />
      <div className="mt-2 h-4 w-2/3 rounded bg-brand-line-dark" />
    </li>
  );
}

// Shows the newest establishments registered in the database and their latest reported status.
function LiveNow() {
  const [businesses, setBusinesses] = useState<LiveBusiness[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    getRecentEstablishments(LIVE_LIMIT, controller.signal)
      .then((items) => setBusinesses(items.map(toLiveBusiness)))
      .catch(() => {
        // An aborted request (the page was left) is not an error for the person
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return (
    <section id="ahora-mismo" className="bg-brand-night text-on-dark italic">
      <div className="mx-auto max-w-[1440px] px-6 py-20 md:px-14 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs tracking-widest text-soft">AHORA MISMO</p>
            <h2 className="mt-5 font-display text-5xl font-extrabold leading-[0.95] tracking-tight md:text-6xl">
              Esto está pasando hoy.
            </h2>
          </div>

          <Link to="/descubrir" className={buttonClasses({ variant: 'outlineDark', size: 'lg' })}>
            Ver todos los negocios
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {loading && (
          <ul className="mt-14 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
            {Array.from({ length: LIVE_LIMIT }, (_, i) => (
              <LiveSkeleton key={i} />
            ))}
          </ul>
        )}

        {!loading && failed && (
          <p role="alert" className="mt-14 text-soft">
            No pudimos cargar los negocios en este momento. Inténtalo de nuevo en unos minutos.
          </p>
        )}

        {!loading && !failed && businesses.length === 0 && (
          <p className="mt-14 text-soft">Aún no hay negocios registrados. ¡Sé el primero!</p>
        )}

        {!loading && !failed && businesses.length > 0 && (
          <ul className="mt-14 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {businesses.map((b) => {
              const s = STATUS[b.status];
              return (
                <li
                  key={b.id}
                  className="rounded-3xl border border-brand-line-dark bg-brand-panel p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ ...cssVar('--c', s.color), backgroundColor: s.tint }}
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-brand-ink"
                    >
                      <span className="size-2 rounded-full bg-(--c)" />
                      {s.label === 'Solo domicilios' ? 'Domicilios' : s.label}
                    </span>
                    <span className="font-mono text-[11px] text-(--text-soft-2)">{b.time}</span>
                  </div>

                  <h3 className="mt-5 font-display text-2xl font-bold leading-tight tracking-tight text-white">
                    {b.name}
                  </h3>
                  <p className="mt-1 text-sm text-(--text-soft-2)">{b.meta}</p>
                  <p className="mt-5 line-clamp-3 leading-snug text-on-dark">“{b.note}”</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------- Landing Page ---------- */

// Combines all landing page sections in their intended display order.
export default function LandingPage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <ForMerchants />
      <LiveNow />
    </>
  );
}