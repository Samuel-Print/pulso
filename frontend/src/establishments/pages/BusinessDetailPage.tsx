import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { StatusDot } from '../../map/components/StatusDot';
import { getStatusLabel } from '../../map/constants';
import { Button, Message } from '../../shared/components';
import { ArrowRightIcon } from '../../shared/components/icons';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, ZONE_OPTIONS } from '../constants';
import { getOwnBusiness } from '../services/establishmentService';
import type { OwnBusinessDetail, SalesChannelType } from '../types';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; mensaje: string }
  | { status: 'ready'; business: OwnBusinessDetail };

const CHANNEL_LABELS: Record<SalesChannelType, string> = {
  presencial: 'Atención presencial',
  domicilios: 'Domicilio propio',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  web: 'Página web',
  rappi: 'Rappi'
};

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? value;

// "10 nov 2026, 3:45 p. m." (or "—" when the date is missing or broken)
function formatDate(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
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
  'break-all underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';

function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-2xl border border-line-default bg-surface-white p-5', className)}>
      <h2 className="font-display text-lg font-bold text-brand-ink">{title}</h2>
      {children}
    </section>
  );
}

// One data point: small label on top, value below
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-brand-ink">{children}</dd>
    </div>
  );
}

const EMPTY = <span className="font-normal text-mute">No registrado</span>;

// Full information of one of the seller's businesses (read only).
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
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

      {state.status === 'ready' && <DetailContent business={state.business} />}
    </div>
  );
}

function DetailContent({ business }: { business: OwnBusinessDetail }) {
  const {
    _id,
    nombre,
    descripcion,
    categoria,
    nit,
    direccion,
    barrioSector,
    zona,
    telefono,
    correo,
    horario,
    redesSociales,
    estadoAtencion,
    estadoNegocio,
    ultimaActualizacionPulso,
    ubicacion,
    canalesVenta,
    activo,
    fechaCreacion,
    fechaActualizacion
  } = business;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Mis negocios · Detalle</p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">{nombre}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-brand-ink',
                BUSINESS_STATUS_STYLES[estadoNegocio].tint
              )}
            >
              <StatusDot status={estadoNegocio} />
              {getStatusLabel(estadoNegocio)}
            </span>
            <span className="rounded-full bg-surface-chip px-3 py-1 text-xs font-semibold text-body">
              {labelOf(ATTENTION_STATUS_OPTIONS, estadoAtencion)}
            </span>
            <span
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold',
                activo ? 'bg-status-normal-tint text-status-normal-dark' : 'bg-surface-chip text-mute'
              )}
            >
              {activo ? 'Habilitado' : 'Deshabilitado'}
            </span>
          </div>
        </div>

        <Link to={`/mis-negocios/${_id}/editar`} className={buttonClasses({ variant: 'primary' })}>
          Editar
        </Link>
      </header>

      {!activo && (
        <Message variant="info">
          Este negocio está deshabilitado: no aparece en el listado ni en el mapa. Puedes habilitarlo de nuevo desde
          Mis negocios.
        </Message>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <Section title="Descripción">
            <p className="text-sm leading-relaxed text-body-2">{descripcion || 'Sin descripción.'}</p>
          </Section>

          <Section title="Información general">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Categoría">{categoria || EMPTY}</Field>
              <Field label="NIT">{nit || EMPTY}</Field>
              <Field label="Zona">{labelOf(ZONE_OPTIONS, zona)}</Field>
              <Field label="Atención">{labelOf(ATTENTION_STATUS_OPTIONS, estadoAtencion)}</Field>
              <Field label="Horario">{horario || EMPTY}</Field>
            </dl>
          </Section>

          <Section title="Contacto y ubicación">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="Dirección">{direccion || EMPTY}</Field>
              <Field label="Barrio o sector">{barrioSector || EMPTY}</Field>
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
              <Field label="Ubicación en el mapa">
                {ubicacion ? (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${ubicacion.lat}&mlon=${ubicacion.lng}#map=17/${ubicacion.lat}/${ubicacion.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    {ubicacion.lat.toFixed(5)}, {ubicacion.lng.toFixed(5)}
                  </a>
                ) : (
                  <span className="font-normal text-mute">Sin ubicación: no aparece en el mapa</span>
                )}
              </Field>
            </dl>
          </Section>
        </div>

        <div className="flex flex-col gap-6">
          <Section title="Canales de venta">
            {canalesVenta.length === 0 ? (
              <p className="text-sm text-mute">Aún no tiene canales de venta.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line-subtle">
                {canalesVenta.map(({ tipo, enlace, activo: canalActivo }) => {
                  const href = enlace ? safeHref(enlace) : undefined;
                  return (
                    <li key={tipo} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-brand-ink">{CHANNEL_LABELS[tipo] ?? tipo}</p>
                        <p className="text-xs text-mute">
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                              {enlace}
                            </a>
                          ) : (
                            enlace || 'Sin enlace'
                          )}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                          canalActivo ? 'bg-status-normal-tint text-status-normal-dark' : 'bg-surface-chip text-mute'
                        )}
                      >
                        {canalActivo ? 'Activo' : 'Pausado'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Redes sociales">
            {redesSociales.length === 0 ? (
              <p className="text-sm text-mute">No tiene redes sociales registradas.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {redesSociales.map(({ red, enlace }) => {
                  const href = safeHref(enlace);
                  return (
                    <li key={`${red}-${enlace}`} className="min-w-0">
                      <p className="text-sm font-semibold text-brand-ink">{red}</p>
                      <p className="text-xs text-mute">
                        {href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                            {enlace}
                          </a>
                        ) : (
                          enlace
                        )}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section title="Registro">
            <dl className="flex flex-col gap-4">
              <Field label="Estado actualizado">{formatDate(ultimaActualizacionPulso)}</Field>
              <Field label="Creado">{formatDate(fechaCreacion)}</Field>
              <Field label="Última modificación">{formatDate(fechaActualizacion)}</Field>
            </dl>
          </Section>
        </div>
      </div>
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
        <div className="h-6 w-56 rounded-full bg-surface-chip" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <div className="h-28 rounded-2xl bg-surface-placeholder" />
          <div className="h-48 rounded-2xl bg-surface-placeholder" />
        </div>
        <div className="flex flex-col gap-6">
          <div className="h-44 rounded-2xl bg-surface-placeholder" />
          <div className="h-32 rounded-2xl bg-surface-placeholder" />
        </div>
      </div>
    </div>
  );
}
