import { ArrowRightIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';

export interface PreviewButton {
  key: string;
  nombre: string;
  pista: string;
}

interface ChannelsPreviewProps {
  buttons: PreviewButton[];
}

// Live preview of the "Pídele directo" buttons the citizen sees in the business profile.
// It is drawn from what is on the screen right now (even before saving) and is not clickable
export function ChannelsPreview({ buttons }: ChannelsPreviewProps) {
  return (
    <section aria-labelledby="preview-title">
      <h2
        id="preview-title"
        className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-mute"
      >
        Así lo ve el ciudadano
      </h2>

      <div className="rounded-2xl border border-line-default bg-surface-white p-4">
        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Pídele directo</p>

        {buttons.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-border px-4 py-5 text-center text-sm text-mute">
            Conecta un canal y déjalo activo para que aparezca aquí.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {buttons.map(({ key, nombre, pista }, index) => {
              // The first one is the main way to order, so it gets the dark button
              const primary = index === 0;
              return (
                <li
                  key={key}
                  className={cn(
                    'flex items-center justify-between gap-3 rounded-xl border px-4 py-3',
                    primary
                      ? 'border-brand-ink bg-brand-ink text-on-dark'
                      : 'border-line-border bg-surface-white text-brand-ink'
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold">{nombre}</span>
                    <span className={cn('block truncate text-xs', primary ? 'text-soft-2' : 'text-mute')}>
                      {pista}
                    </span>
                  </span>
                  <ArrowRightIcon className={cn('size-4 shrink-0', primary && 'text-brand-accent')} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
