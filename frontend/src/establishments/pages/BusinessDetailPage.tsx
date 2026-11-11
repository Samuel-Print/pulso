import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { getStatusLabel } from '../../map/constants';
import { Button, Message, Modal } from '../../shared/components';
import { ArrowRightIcon, CheckIcon } from '../../shared/components/icons';
import { usePanel } from '../../shared/layouts/usePanel';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, ZONE_OPTIONS } from '../constants';
import { getOwnBusiness, setBusinessEnabled } from '../services/establishmentService';
import type { OwnBusinessDetail, SalesChannelType } from '../types';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; mensaje: string }
  | { status: 'ready'; business: OwnBusinessDetail };

// Order and wording of the "Canales de venta" card (the ones the business has go first)
const CHANNELS: { tipo: SalesChannelType; label: string }[] = [
  { tipo: 'domicilios', label: 'Domicilios' },
  { tipo: 'whatsapp', label: 'Pedidos por WhatsApp' },
  { tipo: 'instagram', label: 'Pedidos por Instagram' },
  { tipo: 'rappi', label: 'Domicilios con Rappi' },
  { tipo: 'web', label: 'Pedidos por página web' },
  { tipo: 'presencial', label: 'Atención presencial' }
];

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? value;

// "14 de agosto de 2026" (or "—" when the date is missing or broken)
function formatDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}

// "hace 12 min", "hace 3 h", "hace 2 días"... (falls back to the date after a week)
function timeAgo(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
  return formatDate(iso);
}

// Only http(s) links become clickable: a social network can be saved as "@mi_negocio", which is just text
function safeHref(value: string): string | undefined {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const linkClass =
  'break-all underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent';

// Mono caption used above every value ("DIRECCIÓN", "TU PULSO AHORA"...)
const captionClass = 'font-mono text-[10px] uppercase tracking-[0.15em] text-mute';

const cardClass = 'rounded-3xl border border-line-subtle bg-surface-white p-6';

// One data point inside a soft chip: small label on top, value below
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-surface-paper px-4 py-3">
      <dt className={captionClass}>{label}</dt>
      <dd className="text-sm font-semibold text-brand-ink">{children}</dd>
    </div>
  );
}

const EMPTY = <span className="font-normal text-mute">No registrado</span>;

// Full information of one of the seller's businesses.
// Route: /mis-negocios/:id
export default function BusinessDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getOwnBusiness(id)
      .then((business) => {
        if (!cancelled) setState({ status: 'ready', business });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setState({ status: 'error', mensaje: parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [id, attempt, navigate]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  // Keeps the page in sync after enabling / disabling without asking the API again
  const handleEnabledChange = (activo: boolean) =>
    setState((current) =>
      current.status === 'ready' ? { status: 'ready', business: { ...current.business, activo } } : current
    );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      {/* Arrow back to the list of businesses (always visible, also while loading or on error) */}
      <Link
        to="/mis-negocios"
        className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-body hover:text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
      >
        <ArrowRightIcon className="size-4 rotate-180" />
        Mis negocios
      </Link>

      {state.status === 'loading' && <DetailSkeleton />}

      {state.status === 'error' && (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {state.mensaje}
          </Message>
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </div>
      )}

      {state.status === 'ready' && (
        <DetailContent business={state.business} onEnabledChange={handleEnabledChange} />
      )}
    </div>
  );
}

function DetailContent({
  business,
  onEnabledChange
}: {
  business: OwnBusinessDetail;
  onEnabledChange: (activo: boolean) => void;
}) {
  const navigate = useNavigate();
  // The sidebar only lists enabled businesses, so it is refreshed after every enable / disable
  const { recargarNegocios } = usePanel();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const {
    _id,
    nombre,
    descripcion,
    categoria,
    direccion,
    barrioSector,
    zona,
    telefono,
    correo,
    horario,
    redesSociales,
    estadoAtencion,
    estadoNegocio,
    mensajePulso,
    ultimaActualizacionPulso,
    canalesVenta,
    activo,
    fechaCreacion
  } = business;

  const styles = BUSINESS_STATUS_STYLES[estadoNegocio];
  const zonaLabel = labelOf(ZONE_OPTIONS, zona);

  // "Alimentos y café · Punto fijo · Plaza de Bolívar, Centro"
  const subtitle = [categoria, zonaLabel, barrioSector].filter(Boolean).join(' · ');

  // Active channels first, the rest muted below (same order inside each group)
  const hasChannel = (tipo: SalesChannelType) => canalesVenta.some((c) => c.tipo === tipo && c.activo);
  const channels = [
    ...CHANNELS.filter(({ tipo }) => hasChannel(tipo)),
    ...CHANNELS.filter(({ tipo }) => !hasChannel(tipo))
  ];

  const applyEnabled = async (enabled: boolean) => {
    setPending(true);
    try {
      await setBusinessEnabled(_id, enabled);
      onEnabledChange(enabled);
      toast.success(enabled ? 'Negocio habilitado' : 'Negocio deshabilitado', { description: nombre });
      recargarNegocios();
    } catch (error) {
      const parsed = parseApiError(error);

      if (parsed.status === 401) {
        clearSession();
        toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
        navigate('/login', { replace: true });
        return;
      }

      toast.error(parsed.mensaje);
    } finally {
      setPending(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className={captionClass}>Mis negocios · Detalle</p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">{nombre}</h1>
          {subtitle && <p className="text-sm text-mute">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-3">
          <Link to={`/mis-negocios/${_id}/editar`} className={buttonClasses({ variant: 'secondary' })}>
            Editar
          </Link>
          {activo ? (
            <Button variant="secondary" onClick={() => setConfirmOpen(true)} disabled={pending}>
              Deshabilitar
            </Button>
          ) : (
            <Button variant="primary" onClick={() => void applyEnabled(true)} loading={pending}>
              Habilitar
            </Button>
          )}
        </div>
      </header>

      {!activo && (
        <Message variant="info">
          Este negocio está deshabilitado: no aparece en el listado ni en el mapa. Puedes habilitarlo de nuevo cuando
          quieras.
        </Message>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Left column: current pulse + business information */}
        <div className="flex flex-col gap-6">
          <section aria-label="Tu pulso ahora" className={cn('flex flex-col gap-3 rounded-3xl p-6', styles.tint)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={captionClass}>Tu pulso ahora</p>
              <p className={captionClass}>Actualizado {timeAgo(ultimaActualizacionPulso)}</p>
            </div>
            <p className="font-display text-3xl font-bold text-brand-ink md:text-[32px]">
              {getStatusLabel(estadoNegocio)}
            </p>
            {mensajePulso && <p className="text-base text-body">“{mensajePulso}”</p>}
            <Link to="/mi-pulso" className={buttonClasses({ variant: 'primary', className: 'mt-1 w-fit' })}>
              Cambiar mi pulso
            </Link>
          </section>

          <section className={cn(cardClass, 'flex flex-col gap-5')}>
            <h2 className="font-display text-xl font-bold text-brand-ink">Información del negocio</h2>
            <p className="text-sm leading-relaxed text-body-2">{descripcion || 'Sin descripción.'}</p>

            <dl className="grid gap-3 sm:grid-cols-2">
              <Field label="Dirección">{direccion || EMPTY}</Field>
              <Field label="Barrio / sector">{barrioSector || EMPTY}</Field>
              <Field label="Teléfono">
                {telefono ? (
                  <a href={`tel:${telefono.replace(/[^\d+]/g, '')}`} className={linkClass}>
                    {telefono}
                  </a>
                ) : (
                  EMPTY
                )}
              </Field>
              <Field label="Correo">
                {correo ? (
                  <a href={`mailto:${correo}`} className={linkClass}>
                    {correo}
                  </a>
                ) : (
                  EMPTY
                )}
              </Field>
              <Field label="Horario">{horario || EMPTY}</Field>
              <Field label="Atención">{labelOf(ATTENTION_STATUS_OPTIONS, estadoAtencion)}</Field>
              <Field label="Zona">{zonaLabel}</Field>
              <Field label="Redes sociales">
                {redesSociales.length === 0 ? (
                  EMPTY
                ) : (
                  <span className="flex flex-col gap-0.5">
                    {redesSociales.map(({ red, enlace }) => {
                      const href = safeHref(enlace);
                      return href ? (
                        <a
                          key={`${red}-${enlace}`}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={linkClass}
                        >
                          {enlace}
                        </a>
                      ) : (
                        <span key={`${red}-${enlace}`}>{enlace}</span>
                      );
                    })}
                  </span>
                )}
              </Field>
            </dl>
          </section>
        </div>

        {/* Right column: sales channels + registration */}
        <div className="flex flex-col gap-6">
          <section className={cn(cardClass, 'flex flex-col gap-4')}>
            <h2 className="font-display text-xl font-bold text-brand-ink">Canales de venta</h2>
            <ul className="flex flex-col gap-3">
              {channels.map(({ tipo, label }) => {
                const on = hasChannel(tipo);
                const enlace = canalesVenta.find((c) => c.tipo === tipo)?.enlace;
                const href = on && enlace ? safeHref(enlace) : undefined;

                return (
                  <li key={tipo} className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'flex size-5 shrink-0 items-center justify-center rounded-full',
                        on ? 'bg-status-normal text-surface-white' : 'bg-surface-chip'
                      )}
                    >
                      {on && <CheckIcon className="size-3" />}
                    </span>
                    <span className={cn('text-sm', on ? 'font-medium text-brand-ink' : 'text-mute')}>
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                          {label}
                        </a>
                      ) : (
                        label
                      )}
                      <span className="sr-only">{on ? ': activo' : ': no disponible'}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={cn(cardClass, 'flex flex-col gap-1')}>
            <p className={captionClass}>Registrado</p>
            <p className="text-sm font-semibold text-brand-ink">{formatDate(fechaCreacion)}</p>
            <p className="text-xs text-mute">
              {activo ? 'Habilitado · visible para los ciudadanos' : 'Deshabilitado · oculto para los ciudadanos'}
            </p>
          </section>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`¿Deshabilitar ${nombre}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button loading={pending} onClick={() => void applyEnabled(false)}>
              Deshabilitar
            </Button>
          </>
        }
      >
        <p className="text-sm text-body-2">
          Dejará de aparecer en el listado y en el mapa para los ciudadanos. No se borra nada: puedes habilitarlo de
          nuevo cuando quieras.
        </p>
      </Modal>
    </>
  );
}

// Gray placeholders with the shape of the page while the business loads
function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="h-3 w-40 rounded bg-surface-chip" />
        <div className="h-10 w-72 rounded bg-surface-chip" />
        <div className="h-4 w-64 rounded bg-surface-chip" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <div className="h-40 rounded-3xl bg-surface-placeholder" />
          <div className="h-96 rounded-3xl bg-surface-placeholder" />
        </div>
        <div className="flex flex-col gap-6">
          <div className="h-72 rounded-3xl bg-surface-placeholder" />
          <div className="h-24 rounded-3xl bg-surface-placeholder" />
        </div>
      </div>
    </div>
  );
}
