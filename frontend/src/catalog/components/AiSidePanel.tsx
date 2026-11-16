const STEPS = [
  'Sube las fotos de tus productos.',
  'La IA propone nombres, descripciones y categorías.',
  'Revisa, corrige y aprueba el borrador.',
  'Publica en tu mini-tienda.',
];

// Right column of the catalog: explains the AI flow and tells whether the AI service is up.
// TODO(IA): the AI is not implemented yet, so both cards are static.
// When it exists, replace AI_SERVICE_AVAILABLE with the real health check of the AI service.
const AI_SERVICE_AVAILABLE = true;

export function AiSidePanel() {
  return (
    <aside aria-label="Ayuda del catálogo con IA" className="flex flex-col gap-4">
      <section className="rounded-2xl border border-line-default bg-surface-white p-5">
        <h2 className="font-display text-base font-bold text-brand-ink">Cómo funciona</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-[13px] leading-snug text-body">
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-accent-soft text-[11px] font-semibold text-brand-borgona"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-line-default bg-surface-white p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
          <span
            aria-hidden="true"
            className={AI_SERVICE_AVAILABLE ? 'size-2 rounded-full bg-status-normal' : 'size-2 rounded-full bg-status-cerrado'}
          />
          {AI_SERVICE_AVAILABLE ? 'Servicio de IA disponible' : 'Servicio de IA no disponible'}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-mute">
          Genera tu borrador en menos de 60 segundos. Si no responde, puedes registrar tu catálogo a mano.
        </p>
      </section>
    </aside>
  );
}
