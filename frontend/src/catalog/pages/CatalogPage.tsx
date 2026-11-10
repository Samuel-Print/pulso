import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Message } from '../../shared/components';
import { SearchIcon, SparkleIcon } from '../../shared/components/icons';
import { usePanel } from '../../shared/layouts/usePanel';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { AiSidePanel } from '../components/AiSidePanel';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { getIncompleteProducts, listOwnProducts, publishCatalog } from '../services/catalogService';
import type { IncompleteProduct, OwnProduct } from '../types';
import { describeMissing, normalizeText } from '../utils';

type Filter = 'todos' | 'publicados' | 'borradores';

type LoadResult =
  | { key: string; productos: OwnProduct[] }
  | { key: string; error: string };

// "Borradores" = everything that is not published yet (draft or approved)
const isDraft = (p: OwnProduct) => p.estadoPublicacion !== 'publicado';

// Catalog of the active business (seller panel), laid out as the "Mini-tienda" mockup.
// The business is the one selected in the sidebar (it comes from the panel context).
// Route: /catalogo
export default function CatalogPage() {
  const navigate = useNavigate();
  const { negocios, negocioActivoId, cargandoNegocios, errorNegocios, recargarNegocios } = usePanel();
  const negocio = negocios.find((item) => item._id === negocioActivoId);

  const [filter, setFilter] = useState<Filter>('todos');
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [incomplete, setIncomplete] = useState<IncompleteProduct[]>([]);

  // The answer is tagged with the request that produced it, so a stale answer is never shown
  const requestKey = `${negocioActivoId}:${reloadKey}`;
  const loadingProducts = Boolean(negocioActivoId) && result?.key !== requestKey;

  useEffect(() => {
    if (!negocioActivoId) return;
    let cancelled = false;

    listOwnProducts(negocioActivoId)
      .then((response) => {
        if (!cancelled) setResult({ key: requestKey, productos: response.productos });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setResult({ key: requestKey, error: parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [negocioActivoId, requestKey, navigate]);

  const reload = () => setReloadKey((n) => n + 1);

  const products = result && 'productos' in result && result.key === requestKey ? result.productos : [];
  const loadError = result && 'error' in result && result.key === requestKey ? result.error : null;

  const drafts = products.filter(isDraft);
  const readyCount = drafts.filter((p) => p.faltantesParaPublicar.length === 0).length;
  const counts: Record<Filter, number> = {
    todos: products.length,
    publicados: products.length - drafts.length,
    borradores: drafts.length,
  };

  const visible = useMemo(() => {
    const needle = normalizeText(query);
    return products.filter((p) => {
      if (filter === 'borradores' && !isDraft(p)) return false;
      if (filter === 'publicados' && isDraft(p)) return false;
      if (!needle) return true;
      return normalizeText(`${p.nombre} ${p.categoria ?? ''}`).includes(needle);
    });
  }, [products, filter, query]);

  const handlePublishAll = async () => {
    setPublishingAll(true);
    try {
      const response = await publishCatalog(negocioActivoId);
      toast.success(response.mensaje, {
        description: `${response.productosPublicados} producto(s) publicados.`,
      });
      setIncomplete([]);
      reload();
    } catch (error) {
      // All or nothing: the backend lists which products are not complete yet
      const list = getIncompleteProducts(error);
      if (list.length > 0) setIncomplete(list);
      const parsed = parseApiError(error);
      if (parsed.status === 401) {
        clearSession();
        toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
        navigate('/login', { replace: true });
      } else {
        toast.error(parsed.mensaje);
      }
    } finally {
      setPublishingAll(false);
    }
  };

  // TODO(IA): open the photo upload flow once the AI service is implemented
  const handleAiUpload = () => {
    toast.info('La carga de fotos con IA estará disponible pronto. Por ahora puedes agregar a mano.');
  };

  const filters: { value: Filter; label: string }[] = [
    { value: 'todos', label: 'Todos' },
    { value: 'publicados', label: 'Publicados' },
    { value: 'borradores', label: 'Borradores' },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
            {negocio ? `${negocio.nombre} · ` : ''}Catálogo con IA
          </p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Mini-tienda
          </h1>
          <p className="max-w-xl text-base text-mute">
            Muestra tus productos o servicios en tu perfil. Sube fotos y la IA te propone nombres,
            descripciones y categorías.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/catalogo/manual" className={buttonClasses({ variant: 'secondary' })}>
            Agregar a mano
          </Link>
          <Button variant="accent" onClick={handleAiUpload}>
            <SparkleIcon className="size-4" />
            Cargar fotos con IA
          </Button>
        </div>
      </header>

      {errorNegocios && (
        <Message variant="error" title="No pudimos cargar tus negocios">
          {errorNegocios}{' '}
          <button type="button" onClick={recargarNegocios} className="font-semibold underline">
            Reintentar
          </button>
        </Message>
      )}

      {!cargandoNegocios && !errorNegocios && negocios.length === 0 && (
        <Message variant="warning" title="Aún no tienes un negocio">
          Para armar tu catálogo primero registra un negocio.{' '}
          <Link to="/establecimientos/registrar" className="font-semibold underline">
            Registrar negocio
          </Link>
        </Message>
      )}

      {negocioActivoId && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
          <div className="flex min-w-0 flex-col gap-5">
            {/* Filters + search */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Filtrar productos"
                className="inline-flex gap-1 rounded-xl bg-surface-chip p-1"
              >
                {filters.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={filter === item.value}
                    onClick={() => setFilter(item.value)}
                    className={cn(
                      'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                      filter === item.value ? 'bg-brand-ink text-on-dark' : 'text-body hover:bg-surface-white'
                    )}
                  >
                    {item.label} {counts[item.value]}
                  </button>
                ))}
              </div>

              <label className="relative block w-full sm:w-64">
                <span className="sr-only">Buscar producto</span>
                <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-placeholder" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar producto..."
                  className="h-11 w-full rounded-full border border-line-border bg-surface-white pl-10 pr-4 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
                />
              </label>
            </div>

            {/* Publishing the catalog is all or nothing: say what is ready and what blocks it */}
            {drafts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line-default bg-surface-white px-4 py-3">
                <p className="mr-auto text-sm text-body">
                  {readyCount} de {drafts.length} borrador(es) listos para publicar.
                </p>
                <Link
                  to="/catalogo/borrador"
                  className="inline-flex h-9 items-center justify-center rounded-full border border-line-border bg-surface-white px-4 text-xs font-semibold text-brand-ink transition-colors hover:bg-surface-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
                >
                  Revisar borrador
                </Link>
                <button
                  type="button"
                  disabled={publishingAll}
                  onClick={() => void handlePublishAll()}
                  className="inline-flex h-9 items-center justify-center rounded-full bg-brand-ink px-4 text-xs font-semibold text-on-dark transition-colors hover:bg-brand-panel-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent disabled:cursor-not-allowed disabled:bg-surface-chip disabled:text-mute"
                >
                  {publishingAll ? 'Publicando…' : 'Publicar catálogo'}
                </button>
              </div>
            )}

            {incomplete.length > 0 && (
              <Message variant="warning" title="No se publicó el catálogo" onClose={() => setIncomplete([])}>
                <p>Completa estos productos y vuelve a intentarlo:</p>
                <ul className="mt-1 list-disc pl-5">
                  {incomplete.map((item) => (
                    <li key={item.id}>
                      <strong>{item.nombre}</strong>: falta {describeMissing(item.errores)}
                    </li>
                  ))}
                </ul>
              </Message>
            )}

            {loadError && (
              <Message variant="error" title="No pudimos cargar el catálogo">
                {loadError}{' '}
                <button type="button" onClick={reload} className="font-semibold underline">
                  Reintentar
                </button>
              </Message>
            )}

            {loadingProducts && (
              <ul aria-label="Cargando productos" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }, (_, index) => (
                  <ProductCardSkeleton key={index} />
                ))}
              </ul>
            )}

            {!loadingProducts && !loadError && products.length === 0 && (
              <Message variant="info" title="Aún no hay productos en tu mini-tienda">
                Agrega tu primer producto para empezar.{' '}
                <Link to="/catalogo/manual" className="font-semibold underline">
                  Agregar a mano
                </Link>
              </Message>
            )}

            {!loadingProducts && products.length > 0 && visible.length === 0 && (
              <p className="text-sm text-mute">No hay productos que coincidan con tu búsqueda.</p>
            )}

            {visible.length > 0 && (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </ul>
            )}
          </div>

          <AiSidePanel />
        </div>
      )}
    </div>
  );
}
