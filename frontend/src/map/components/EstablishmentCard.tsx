import { BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import { cn } from '../../shared/utils/cn';
import { MAP_CHANNEL_ABBREVIATIONS, getStatusLabel } from '../constants';
import type { MapEstablishment } from '../types';
import { formatUpdated } from '../utils';
import { StatusDot } from './StatusDot';

interface EstablishmentCardProps {
  establishment: MapEstablishment;
  selected: boolean;
  onSelect: (id: string) => void;
}

// One row of the list: name, category and zone, status tag, sales channels and today's message.
// The whole card is a button so it can be reached and activated with the keyboard
export function EstablishmentCard({ establishment, selected, onSelect }: EstablishmentCardProps) {
  const { id, nombre, categoria, zona, estadoNegocio, canales, mensajeDelDia, actualizadoHaceMin } = establishment;

  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      aria-pressed={selected}
      className={cn(
        'flex w-full cursor-pointer flex-col gap-2 rounded-2xl border-[1.5px] px-4 py-3.5 text-left transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink',
        selected ? 'border-brand-ink bg-surface-white' : 'border-transparent hover:bg-surface-white'
      )}
    >
      <span className="flex items-center gap-2.5">
        <StatusDot status={estadoNegocio} className="size-3" />
        <span className="min-w-0 flex-1 truncate font-display text-[17px] font-semibold text-brand-ink">
          {nombre}
        </span>
        <span className="shrink-0 font-mono text-[11px] text-mute">{formatUpdated(actualizadoHaceMin)}</span>
      </span>

      <span className="pl-5.5 text-sm text-mute">
        {categoria} · {zona}
      </span>

      <span className="flex flex-wrap items-center gap-1.5 pl-5.5">
        <span
          className={cn(
            'rounded-full px-2.5 py-1 text-xs font-semibold text-brand-ink',
            BUSINESS_STATUS_STYLES[estadoNegocio].tint
          )}
        >
          {getStatusLabel(estadoNegocio)}
        </span>
        {canales.map((channel) => (
          <span
            key={channel}
            className="rounded-md border border-line-border px-1.5 py-0.5 font-mono text-[10px] text-body-2"
          >
            {MAP_CHANNEL_ABBREVIATIONS[channel]}
          </span>
        ))}
      </span>

      {mensajeDelDia && <span className="pl-5.5 text-sm text-body-2">“{mensajeDelDia}”</span>}
    </button>
  );
}
