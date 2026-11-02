import { BUSINESS_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, CHANNEL_ABBREVIATIONS } from '../constants';
import type { BusinessStatus, SalesChannelType } from '../types';
import { cn } from '../../shared/utils/cn';

interface EstablishmentPreviewProps {
  name: string;
  category: string;
  neighborhood: string;
  businessStatus: string;
  channels: SalesChannelType[];
}

// Card that reflects the typed values the way a citizen will see the business on the map list.
// Empty values fall back to neutral placeholders so the layout never collapses.
export function EstablishmentPreview({
  name,
  category,
  neighborhood,
  businessStatus,
  channels
}: EstablishmentPreviewProps) {
  const status = BUSINESS_STATUS_OPTIONS.find((option) => option.value === businessStatus);
  const styles = status ? BUSINESS_STATUS_STYLES[status.value as BusinessStatus] : null;
  const subtitle = [category, neighborhood].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line-default bg-surface-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn('size-2.5 shrink-0 rounded-full', styles ? styles.dot : 'bg-line-border')}
          />
          <p className="truncate font-display text-lg font-bold text-brand-ink">
            {name.trim() || 'Nombre de tu negocio'}
          </p>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-wider text-mute">ahora</span>
      </div>

      <p className="text-sm text-mute">{subtitle || 'Categoría · Barrio'}</p>

      {status && styles && (
        <span
          className={cn(
            'inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-brand-ink',
            styles.tint
          )}
        >
          <span aria-hidden="true" className={cn('size-2 rounded-full', styles.dot)} />
          {status.label}
        </span>
      )}

      {channels.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {channels.map((channel) => (
            <li
              key={channel}
              className="rounded-md bg-surface-chip px-2 py-0.5 font-mono text-[11px] font-medium text-body"
            >
              {CHANNEL_ABBREVIATIONS[channel]}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
