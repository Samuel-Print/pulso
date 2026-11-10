import { GlobeIcon } from '../../shared/components/icons';
import { Switch } from '../../shared/components/Switch';
import { cn } from '../../shared/utils/cn';
import type { LinkChannelConfig } from '../channelLinks';

interface ChannelCardProps {
  channel: LinkChannelConfig;
  // What is written in the field and whether the channel is on
  enlace: string;
  activo: boolean;
  error?: string;
  onLinkChange: (value: string) => void;
  onLinkBlur: () => void;
  onActiveChange: (activo: boolean) => void;
}

// Editor of one channel: avatar, name, on/off switch and the link field.
// A channel without a link is "Sin conectar" and its switch is locked until a link is written
export function ChannelCard({
  channel,
  enlace,
  activo,
  error,
  onLinkChange,
  onLinkBlur,
  onActiveChange
}: ChannelCardProps) {
  const { tipo, nombre, descripcion, inicial, placeholder } = channel;
  const connected = enlace.trim() !== '';
  const inputId = `canal-${tipo}-enlace`;
  const errorId = `${inputId}-error`;

  const status = !connected ? 'Sin conectar' : activo ? 'Activo' : 'Pausado';

  return (
    <li className="rounded-2xl border border-line-default bg-surface-white p-5">
      <div className="flex items-center gap-3">
        {/* Avatar: dark when the channel has a link, gray when it does not */}
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold transition-colors',
            connected ? 'bg-brand-ink text-on-dark' : 'bg-surface-chip text-mute'
          )}
        >
          {inicial ?? <GlobeIcon className="size-4" />}
        </span>

        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-base font-semibold text-brand-ink">{nombre}</h2>
          <p className="truncate text-xs text-mute">{descripcion}</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-mute" aria-live="polite">
            {status}
          </span>
          <Switch
            checked={connected && activo}
            onChange={onActiveChange}
            disabled={!connected}
            label={`${nombre} activo`}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-xs font-semibold text-body">
          Enlace
        </label>
        <input
          id={inputId}
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          value={enlace}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onLinkChange(event.target.value)}
          onBlur={onLinkBlur}
          className={cn(
            'h-11 w-full rounded-xl border bg-surface-white px-4 text-sm text-brand-ink',
            'outline-none transition-colors placeholder:text-placeholder',
            error ? 'border-brand-borgona' : 'border-line-border focus:border-brand-ink'
          )}
        />
        {error && (
          <p id={errorId} role="alert" className="text-sm text-brand-borgona">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}
