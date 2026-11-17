import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPublishedProducts } from '../../catalog/services/catalogService';
import type { PublicProduct } from '../../catalog/types';
import { formatPrice, normalizeText } from '../../catalog/utils';
import { BUSINESS_STATUS_STYLES } from '../../establishments/constants';
import { Logo, Message } from '../../shared/components';
import { ArrowRightIcon, SearchIcon } from '../../shared/components/icons';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { parseApiError } from '../../shared/utils/apiError';
import { cn } from '../../shared/utils/cn';
import { ProductPhoto } from '../components/ProductPhoto';
import { StatusDot } from '../components/StatusDot';
import { getStatusLabel } from '../constants';
import { getMapEstablishment } from '../services/mapService';
import type { MapEstablishment } from '../types';
import { whatsappProductLink } from '../utils';

type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; establishment: MapEstablishment | null; products: PublicProduct[] };

// Value of the "Todas" category chip
const ALL = '';

// Top bar shared by every state of the page: logo and the way back to the map
function TopBar({ backTo }: { backTo: string }) {
  return (
    <header className="bg-brand-night">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
        <Link to="/" aria-label="Pulso, ir al inicio">
          <Logo tone="light" />
        </Link>
        <Link to={backTo} className={buttonClasses({ variant: 'outlineDark' })}>
          <ArrowRightIcon className="size-4 rotate-180" />
          Volver al mapa
        </Link>
      </div>
    </header>
  );
}

// Card of one product: big photo, category, title, description, price and the WhatsApp button
function ProductCard({ product, whatsappHref }: { product: PublicProduct; whatsappHref?: string }) {
  const extraPhotos = product.fotos.length - 1;

  return (
    <li className="group flex flex-col overflow-hidden rounded-2xl border border-line-default bg-surface-white transition-shadow hover:shadow-lg">
      <div className="relative">
        <ProductPhoto
          product={product}
          className="aspect-4/3 w-full"
          imgClassName="transition-transform duration-300 group-hover:scale-105"
        />
        {extraPhotos > 0 && (
          <span className="absolute right-3 top-3 rounded-full bg-brand-ink/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-on-dark">
            +{extraPhotos} {extraPhotos === 1 ? 'foto' : 'fotos'}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.categoria && (
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">{product.categoria}</p>
        )}
        <h3 className="font-display text-lg font-bold leading-tight text-brand-ink">{product.nombre}</h3>
        {product.descripcion && (
          <p className="line-clamp-3 text-sm leading-relaxed text-body-2">{product.descripcion}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          {typeof product.precio === 'number' ? (
            <p className="font-display text-xl font-bold text-brand-ink">{formatPrice(product.precio)}</p>
          ) : (
            <p className="text-sm text-mute">Consulta el precio</p>
          )}

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Preguntar por ${product.nombre} por WhatsApp`}
              className={buttonClasses({ variant: 'primary', className: 'h-9 px-4 text-xs' })}
            >
              Pedir
              <ArrowRightIcon className="size-3.5" />
            </a>
          )}
        </div>
      </div>
    </li>
  );
}

function GridSkeleton() {
  return (
    <ul aria-hidden="true" className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => (
        <li key={index} className="overflow-hidden rounded-2xl border border-line-default bg-surface-white">
          <div className="aspect-4/3 bg-surface-placeholder" />
          <div className="flex flex-col gap-2 p-4">
            <div className="h-2.5 w-1/3 rounded bg-surface-chip" />
            <div className="h-4 w-4/5 rounded bg-surface-chip" />
            <div className="h-3 w-full rounded bg-surface-chip" />
            <div className="h-3 w-2/3 rounded bg-surface-chip" />
            <div className="mt-3 h-6 w-1/3 rounded bg-surface-chip" />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Full screen mini-store of a business. Route: /descubrir/:id/mini-tienda
// Public (no login): shows every published product with photo, title, description and price
export default function MiniStorePage() {
  const { id = '' } = useParams();
  const backTo = `/descubrir?negocio=${id}`;

  const [state, setState] = useState<PageState>({ status: 'loading' });
  // Changing this number runs the requests again ("Intentar de nuevo")
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(ALL);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([getMapEstablishment(id, controller.signal), getPublishedProducts(id)])
      .then(([establishment, response]) => {
        if (controller.signal.aborted) return;
        setState({ status: 'ready', establishment, products: response.productos });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', message: parseApiError(error).mensaje });
      });

    return () => controller.abort();
  }, [id, attempt]);

  const products = useMemo(() => (state.status === 'ready' ? state.products : []), [state]);

  // Category chips are built from the products, so a new category appears by itself
  const categories = useMemo(
    () => [...new Set(products.map((item) => item.categoria).filter((item): item is string => Boolean(item)))].sort(),
    [products]
  );

  const visible = useMemo(() => {
    const query = normalizeText(search);
    return products.filter((item) => {
      if (category !== ALL && item.categoria !== category) return false;
      if (!query) return true;
      return normalizeText([item.nombre, item.descripcion ?? '', item.categoria ?? ''].join(' ')).includes(query);
    });
  }, [products, search, category]);

  function retry() {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }

  function clearFilters() {
    setSearch('');
    setCategory(ALL);
  }

  // ---- Loading, error and "business not found" ----
  if (state.status !== 'ready' || !state.establishment) {
    return (
      <div className="flex min-h-dvh flex-1 flex-col bg-surface-paper italic">
        <TopBar backTo="/descubrir" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:px-6">
          {state.status === 'loading' && <GridSkeleton />}

          {state.status === 'error' && (
            <Message variant="error" title="No pudimos cargar la mini-tienda">
              <p>{state.message}</p>
              <button
                type="button"
                onClick={retry}
                className="mt-3 cursor-pointer font-semibold underline underline-offset-2"
              >
                Intentar de nuevo
              </button>
            </Message>
          )}

          {state.status === 'ready' && !state.establishment && (
            <Message variant="warning" title="No encontramos este negocio">
              <p>Puede que ya no esté disponible. Vuelve al mapa para explorar otros negocios.</p>
            </Message>
          )}
        </main>
      </div>
    );
  }

  const { establishment } = state;
  const hasFilters = search.trim() !== '' || category !== ALL;
  const storeWhatsapp = whatsappProductLink(
    establishment,
    'Hola, vi tu mini-tienda en Pulso y quiero hacerte una pregunta.'
  );

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-surface-paper italic">
      <TopBar backTo={backTo} />

      {/* Header of the business: takes the tint of its status, like the detail panel of the map */}
      <section className={cn('border-b border-line-default', BUSINESS_STATUS_STYLES[establishment.estadoNegocio].tint)}>
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 md:flex-row md:items-end md:justify-between md:px-6 md:py-10">
          <div className="flex flex-col gap-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-body-2">Mini-tienda</p>
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-brand-ink md:text-5xl">
              {establishment.nombre}
            </h1>
            <p className="text-sm text-body-2">
              {establishment.categoria} · {establishment.sector}
            </p>
            <p className="mt-1 flex items-center gap-3 font-display text-base font-semibold text-brand-ink">
              <StatusDot status={establishment.estadoNegocio} halo />
              {getStatusLabel(establishment.estadoNegocio)}
            </p>
          </div>

          {storeWhatsapp && (
            <a
              href={storeWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
            >
              Escríbele por WhatsApp
              <ArrowRightIcon className="size-4" />
            </a>
          )}
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 md:px-6">
        {products.length === 0 ? (
          <Message variant="info" title="Aún no hay productos publicados">
            <p>Este negocio todavía no ha publicado su mini-tienda. Vuelve pronto o escríbele directamente.</p>
          </Message>
        ) : (
          <>
            {/* Search and category chips */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <form role="search" onSubmit={(event) => event.preventDefault()} className="relative w-full sm:max-w-md">
                  <label htmlFor="mini-store-search" className="sr-only">
                    Buscar en esta mini-tienda
                  </label>
                  <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mute" />
                  <input
                    id="mini-store-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Busca un producto…"
                    className="h-11 w-full rounded-full border border-line-border bg-surface-white pl-11 pr-4 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
                  />
                </form>

                <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-mute" aria-live="polite">
                  {visible.length} de {products.length} {products.length === 1 ? 'producto' : 'productos'}
                </p>
              </div>

              {categories.length > 1 && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
                  {[ALL, ...categories].map((item) => {
                    const active = category === item;
                    return (
                      <button
                        key={item || 'todas'}
                        type="button"
                        onClick={() => setCategory(item)}
                        aria-pressed={active}
                        className={cn(
                          'h-10 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink',
                          active
                            ? 'border-brand-ink bg-brand-ink text-on-dark'
                            : 'border-line-border bg-surface-white text-brand-ink hover:bg-surface-chip'
                        )}
                      >
                        {item || 'Todas'}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Grid of products */}
            {visible.length === 0 ? (
              <Message variant="info" title="Ningún producto coincide con tu búsqueda">
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-1 cursor-pointer font-semibold underline underline-offset-2"
                  >
                    Quitar filtros
                  </button>
                )}
              </Message>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    whatsappHref={whatsappProductLink(
                      establishment,
                      `Hola, vi "${product.nombre}" en tu mini-tienda de Pulso. ¿Está disponible?`
                    )}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  );
}
