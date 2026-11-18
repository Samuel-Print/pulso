import { cn } from '../../shared/utils/cn';
import { STATUS_THEME, statusLabel } from '../constants';
import { timeAgo } from '../utils/timeAgo';
import type { PulseBusiness } from '../types';

interface CitizenPreviewProps {
  business: PulseBusiness;
  // Current time, to refresh "hace 12 min"
  now: number;
}

// "Así te ve el ciudadano": card that previews how the business looks to the citizens
export function CitizenPreview({ business, now }: CitizenPreviewProps) {
  const theme = STATUS_THEME[business.estadoNegocio];
  const place = [business.categoria, business.barrioSector].filter(Boolean).join(' · ');

  return (
    <article
      aria-label="Vista previa de tu negocio"
      // A hidden business is shown dimmed: the citizens do not see it
      className={cn('rounded-3xl border border-line-default bg-surface-white p-6', !business.activo && 'opacity-60')}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-brand-ink', theme.tint)}
        >
          <span aria-hidden="true" className={cn('status-blink size-2.5 rounded-full', theme.dot)} />
          {statusLabel(business.estadoNegocio)}
        </span>
        <span className="font-mono text-xs text-mute">{timeAgo(business.actualizadoEn, now)}</span>
      </div>

      <h3 className="mt-5 font-display text-3xl leading-none font-bold tracking-tighter break-words text-brand-ink uppercase sm:text-[40px]">
        {business.nombre}
      </h3>

      {place && <p className="mt-2 text-mute">{place}</p>}

      {business.mensajePulso && <p className="mt-4 text-lg text-brand-ink">“{business.mensajePulso}”</p>}

      {!business.activo && (
        <p className="mt-4 text-sm font-semibold text-mute">Tu negocio está oculto: los ciudadanos no lo ven.</p>
      )}
    </article>
  );
}