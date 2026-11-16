import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Message } from '../../shared/components';
import { ArrowRightIcon, LockIcon } from '../../shared/components/icons';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { getPublishedProducts } from '../../catalog/services/catalogService';
import type { PublicProduct } from '../../catalog/types';
import { formatPrice, photoSrc } from '../../catalog/utils';
import { StatusDot } from '../../map/components/StatusDot';
import { getStatusLabel } from '../../map/constants';
import { formatUpdated } from '../../map/utils';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_STYLES, ZONE_OPTIONS } from '../constants';
import { getExploreBusiness } from '../services/establishmentService';
import type { ExploreBusinessDetail } from '../types';

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; mensaje: string; notFound: boolean }
  | { status: 'ready'; business: ExploreBusinessDetail };

type ProductsState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: PublicProduct[] };

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T) =>
  options.find((option) => option.value === value)?.label ?? value;

// "hace 1 h" from an ISO date ("—" when it is missing or broken)
function updatedText(iso: string | null): string {
  const time = iso ? new Date(iso).getTime() : NaN;
  if (Number.isNaN(time)) return '—';
  return formatUpdated(Math.max(0, Math.round((Date.now() - time) / 60000)));
}

// "16 de agosto de 2026"
function formatDay(iso: string | null): string {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('es-CO', { dateStyle: 'long' }) : '—';
}

// Only http(s) links become clickable
function safeHref(value: string): string | undefined {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const digitsOf = (phone: string) => phone.replace(/\D/g, '');

interface DirectChannel {
  name: string;
  hint: string;
  href: string;
}

// "Pídele directo" buttons. WhatsApp goes first (the main way to order); in-person sales have no link
function getDirectChannels(business: ExploreBusinessDetail): DirectChannel[] {
  const link = (tipo: string) => {
    const channel = business.canalesVenta.find((item) => item.tipo === tipo);
    return channel ? safeHref(channel.enlace) : undefined;
  };
  const has = (tipo: string) => business.canalesVenta.some((item) => item.tipo === tipo);
  const channels: DirectChannel[] = [];

  if (has('whatsapp')) {
    // Without a saved link, the business phone is used (57 is the country code of Colombia)
    channels.push({
      name: 'WhatsApp',
      hint: 'Escríbele y pide directo',
      href: link('whatsapp') ?? `https://wa.me/57${digitsOf(business.telefono)}`
    });
  }
  if (link('instagram')) channels.push({ name: 'Instagram', hint: 'Mira su catálogo y novedades', href: link('instagram')! });
  if (link('rappi')) channels.push({ name: 'Domicilios con Rappi', hint: 'Pide con domicilio', href: link('rappi')! });
  if (link('web')) channels.push({ name: 'Página web', hint: 'Visita su tienda en línea', href: link('web')! });
  if (has('domicilios')) {
    channels.push({ name: 'Domicilio propio', hint: 'Llama y te lo llevan', href: `tel:+57${digitsOf(business.telefono)}` });
  }

  return channels;
}

function Card({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-2xl border border-line-default bg-surface-white p-5', className)}>
      {title && <h2 className="font-display text-xl font-bold text-brand-ink">{title}</h2>}
      {children}
    </section>
  );
}

// Gray box with a small label on top, like the information tiles of the design
function InfoTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-surface-paper px-4 py-3">
      <dt className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">{label}</dt>
      <dd className="mt-1 break-words text-sm text-brand-ink">{children}</dd>
    </div>
  );
}

const linkClass =
  'underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';

// Read-only detail of a business of another person. Nothing can be edited or disabled here.
// Route: /explorar/:id
export default function ExploreBusinessDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [products, setProducts] = useState<ProductsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getExploreBusiness(id)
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
        setState({ status: 'error', mensaje: parsed.mensaje, notFound: parsed.status === 404 });
      });

    // The products are secondary: if they fail, the rest of the page still shows
    getPublishedProducts(id)
      .then((data) => {
        if (!cancelled) setProducts({ status: 'ready', items: data.productos });
      })
      .catch(() => {
        if (!cancelled) setProducts({ status: 'error' });
      });

    return () => {
      cancelled = true;
    };
  }, [id, attempt, navigate]);

  const retry = () => {
    setState({ status: 'loading' });
    setProducts({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      {state.status === 'loading' && <DetailSkeleton />}

      {state.status === 'error' && (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {state.mensaje}
          </Message>
          <div className="flex gap-3">
            {!state.notFound && (
              <Button variant="secondary" onClick={retry}>
                Reintentar
              </Button>
            )}
            <Link to="/explorar" className={buttonClasses({ variant: 'secondary' })}>
              Volver al listado
            </Link>
          </div>
        </div>
      )}

      {state.status === 'ready' && <DetailContent business={state.business} products={products} />}
    </div>
  );
}

function DetailContent({ business, products }: { business: ExploreBusinessDetail; products: ProductsState }) {
  const {
    nombre,
    descripcion,
    categoria,
    direccion,
    barrioSector,
    zona,
    telefono,
    correo,
    horario,
    estadoAtencion,
    estadoNegocio,
    actualizadaEn,
    registradoEn
  } = business;
  const styles = BUSINESS_STATUS_STYLES[estadoNegocio];
  const channels = getDirectChannels(business);

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Explorar negocios · Detalle</p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">{nombre}</h1>
          <p className="text-base text-mute">
            {[categoria?.nombre, labelOf(ZONE_OPTIONS, zona), `${barrioSector}, Pereira`].filter(Boolean).join(' · ')}
          </p>
        </div>

        <Link to="/explorar" className={buttonClasses({ variant: 'secondary' })}>
          Volver al listado
        </Link>
      </header>

      <p className="flex items-center gap-2.5 rounded-xl bg-surface-chip px-4 py-2.5 text-sm text-body-2">
        <LockIcon className="size-4 shrink-0 text-mute" />
        Solo lectura: aquí no puedes editar ni deshabilitar este negocio. Solo su propietario puede hacerlo.
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className={cn('flex flex-col gap-2 rounded-2xl p-5', styles.tint)}>
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-body-2">Estado actual</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-body-2">
                Actualizado {updatedText(actualizadaEn)}
              </p>
            </div>
            <h2 className="flex items-center gap-3 font-display text-2xl font-bold text-brand-ink">
              <StatusDot status={estadoNegocio} halo />
              {getStatusLabel(estadoNegocio)}
            </h2>
          </section>

          <Card title="Información del negocio">
            <p className="text-sm leading-relaxed text-body-2">{descripcion || 'Sin descripción.'}</p>
            <dl className="grid gap-3 sm:grid-cols-2">
              <InfoTile label="Dirección">{direccion}</InfoTile>
              <InfoTile label="Barrio / sector">{barrioSector}</InfoTile>
              <InfoTile label="Teléfono">
                <a href={`tel:+57${digitsOf(telefono)}`} className={linkClass}>
                  {telefono}
                </a>
              </InfoTile>
              <InfoTile label="Correo">
                <a href={`mailto:${correo}`} className={linkClass}>
                  {correo}
                </a>
              </InfoTile>
              <InfoTile label="Horario">{horario}</InfoTile>
              <InfoTile label="Atención">{labelOf(ATTENTION_STATUS_OPTIONS, estadoAtencion)}</InfoTile>
            </dl>
          </Card>

          <Card title="Productos y servicios">
            <ProductsGrid state={products} />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <h2 className="font-mono text-[10px] font-normal uppercase tracking-[0.15em] text-mute">Pídele directo</h2>
            {channels.length === 0 ? (
              <p className="text-sm text-mute">Este negocio aún no tiene canales para pedir directo.</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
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
                          'group flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink',
                          primary
                            ? 'border-brand-ink bg-brand-ink text-on-dark hover:bg-brand-panel-2'
                            : 'border-line-border bg-surface-white text-brand-ink hover:border-brand-ink'
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block text-[15px] font-semibold">{name}</span>
                          <span className={cn('block text-xs', primary ? 'text-soft-2' : 'text-mute')}>{hint}</span>
                        </span>
                        <ArrowRightIcon className={cn('size-4 shrink-0', primary && 'text-brand-accent')} />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="gap-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Registrado</p>
            <p className="font-display text-base font-bold text-brand-ink">{formatDay(registradoEn)}</p>
            <p className="text-xs text-mute">Habilitado · visible para los ciudadanos</p>
          </Card>
        </div>
      </div>
    </>
  );
}

// Published products of the business: photo (or its initial), name and price
function ProductsGrid({ state }: { state: ProductsState }) {
  if (state.status === 'loading') {
    return (
      <div aria-hidden="true" className="grid animate-pulse grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-24 rounded-xl bg-surface-placeholder" />
        ))}
      </div>
    );
  }
  if (state.status === 'error') {
    return <p className="text-sm text-mute">No pudimos cargar los productos en este momento.</p>;
  }
  if (state.items.length === 0) {
    return <p className="text-sm text-mute">Este negocio aún no ha publicado productos.</p>;
  }

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-4">
      {state.items.map((product) => (
        <li key={product._id} className="min-w-0">
          <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl bg-surface-placeholder">
            {product.fotos[0] ? (
              <img src={photoSrc(product.fotos[0])} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <span aria-hidden="true" className="font-display text-3xl font-bold text-mute">
                {product.nombre.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <p className="mt-2 truncate text-sm font-semibold text-brand-ink">{product.nombre}</p>
          {formatPrice(product.precio) && <p className="text-xs text-mute">{formatPrice(product.precio)}</p>}
        </li>
      ))}
    </ul>
  );
}

// Gray placeholders with the shape of the page while the business loads
function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="h-3 w-48 rounded bg-surface-chip" />
        <div className="h-10 w-72 rounded bg-surface-chip" />
        <div className="h-4 w-64 rounded bg-surface-chip" />
      </div>
      <div className="h-10 rounded-xl bg-surface-chip" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex flex-col gap-6">
          <div className="h-24 rounded-2xl bg-surface-placeholder" />
          <div className="h-64 rounded-2xl bg-surface-placeholder" />
        </div>
        <div className="h-48 rounded-2xl bg-surface-placeholder" />
      </div>
    </div>
  );
}
