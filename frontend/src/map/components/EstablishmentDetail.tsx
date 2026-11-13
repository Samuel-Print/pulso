import type { ReactNode } from 'react';
import { BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import { ArrowRightIcon, CloseIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';
import { getStatusLabel } from '../constants';
import type { MapEstablishment } from '../types';
import { formatUpdated } from '../utils';
import { MiniStore } from './MiniStore';
import { StatusDot } from './StatusDot';

interface EstablishmentDetailProps {
  establishment: MapEstablishment;
  onClose: () => void;
  className?: string;
}

interface DirectChannel {
  name: string;
  hint: string;
  href: string;
}

// Keeps only the digits of a phone number: "300 000 0001" -> "3000000001"
function digitsOf(phone: string): string {
  return phone.replace(/\D/g, '');
}

// Builds the "Pídele directo" buttons from the channels the business has.
// Order is fixed (WhatsApp first) so the main way to order is always on top
function getDirectChannels(establishment: MapEstablishment): DirectChannel[] {
  const { canales, telefono, whatsappUrl, instagramUrl, rappiUrl, webUrl } = establishment;
  const channels: DirectChannel[] = [];

  if (canales.includes('whatsapp')) {
    // The link the merchant saved in "Canales de venta" wins; without one, the business phone is used
    // (57 is the country code of Colombia)
    channels.push({
      name: 'WhatsApp',
      hint: 'Escríbele y pide directo',
      href: whatsappUrl ?? `https://wa.me/57${digitsOf(telefono)}`
    });
  }
  if (canales.includes('rappi') && rappiUrl) {
    channels.push({ name: 'Rappi', hint: 'Pide con domicilio', href: rappiUrl });
  }
  if (canales.includes('instagram') && instagramUrl) {
    channels.push({ name: 'Instagram', hint: 'Mira su catálogo y novedades', href: instagramUrl });
  }
  if (canales.includes('web') && webUrl) {
    channels.push({ name: 'Página web', hint: 'Visita su tienda en línea', href: webUrl });
  }
  if (canales.includes('domicilios')) {
    channels.push({ name: 'Domicilio propio', hint: 'Llama y te lo llevan', href: `tel:+57${digitsOf(telefono)}` });
  }

  return channels;
}

function InfoBox({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line-default px-4 py-2.5">
      <p className="font-mono text-[10px] uppercase tracking-wider text-mute">{label}</p>
      <div className="mt-0.5 text-sm font-semibold text-brand-ink">{children}</div>
    </div>
  );
}

// Right panel: everything a citizen needs to contact the selected business.
// The header takes the tint of the business status, like the design
export function EstablishmentDetail({ establishment, onClose, className }: EstablishmentDetailProps) {
  const { nombre, categoria, sector, estadoNegocio, mensajeDelDia, descripcion, horario, telefono, actualizadoHaceMin } =
    establishment;
  const channels = getDirectChannels(establishment);

  return (
    <aside
      aria-label={`Detalle de ${nombre}`}
      className={cn('panel-in flex min-h-0 flex-col overflow-y-auto bg-surface-white', className)}
    >
      <header className={cn('flex flex-col gap-3 px-6 pb-5 pt-5', BUSINESS_STATUS_STYLES[estadoNegocio].tint)}>
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-body-2">
            <StatusDot status={estadoNegocio} />
            Actualizado {formatUpdated(actualizadoHaceMin)}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-line-border bg-surface-white text-brand-ink transition-colors hover:bg-surface-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div>
          <h2 className="font-display text-[30px] font-bold leading-tight tracking-tight text-brand-ink">{nombre}</h2>
          <p className="mt-1 text-sm text-body-2">
            {categoria} · {sector}
          </p>
        </div>

        <p className="flex items-center gap-3 font-display text-[17px] font-semibold text-brand-ink">
          <StatusDot status={estadoNegocio} halo />
          {getStatusLabel(estadoNegocio)}
        </p>
      </header>

      <div className="flex flex-col gap-5 px-6 py-5">
        {mensajeDelDia && (
          <div className="rounded-xl bg-surface-paper px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-mute">Hoy</p>
            <p className="mt-0.5 text-[17px] font-semibold text-brand-ink">{mensajeDelDia}</p>
          </div>
        )}

        <p className="text-sm leading-relaxed text-body-2">{descripcion}</p>

        <div className="grid grid-cols-2 gap-3">
          <InfoBox label="Horario">{horario}</InfoBox>
          <InfoBox label="Teléfono">
            <a
              href={`tel:+57${digitsOf(telefono)}`}
              className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
            >
              {telefono}
            </a>
          </InfoBox>
        </div>

        {channels.length > 0 && (
          <section aria-labelledby="direct-channels-title" className="flex flex-col gap-2.5">
            <h3
              id="direct-channels-title"
              className="font-mono text-[10px] uppercase tracking-wider text-mute"
            >
              Pídele directo
            </h3>
            <ul className="flex flex-col gap-2">
              {channels.map(({ name, hint, href }, index) => {
                // The first channel is the main way to order, so it gets the dark button
                const primary = index === 0;
                return (
                  <li key={name}>
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel="noopener noreferrer"
                      className={cn(
                        'group flex items-center justify-between gap-3 rounded-xl px-4 py-3 transition-colors',
                        'border border-line-border bg-surface-white text-brand-ink',
                        'hover:border-brand-ink hover:bg-brand-ink hover:text-on-dark',
                        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink'
                      )}
                    >
                      <span>
                        <span className="block text-[15px] font-semibold">{name}</span>
                        <span className={cn('block text-xs', primary ? 'text-soft-2' : 'text-mute')}>{hint}</span>
                      </span>
                      <ArrowRightIcon className="size-4 shrink-0 transition-colors group-hover:text-brand-accent" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Products of the business: 3 in the panel and a button for the full catalog */}
        <MiniStore establishmentId={establishment.id} />
      </div>
    </aside>
  );
}
