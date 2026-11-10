import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Message, Select } from '../../shared/components';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { ProductCard } from '../components/ProductCard';
import { useOwnEstablishments } from '../hooks/useOwnEstablishments';
import {
  getIncompleteProducts,
  listOwnProducts,
  publishCatalog,
  publishProduct,
} from '../services/catalogService';
import type { IncompleteProduct, OwnProduct } from '../types';
import { describeMissing } from '../utils';

type Filter = 'todos' | 'pendientes' | 'publicados';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'pendientes', label: 'Pendientes' },
  { value: 'publicados', label: 'Publicados' },
];

type LoadResult =
  | { key: string; productos: OwnProduct[] }
  | { key: string; error: string };

// Catalog review (seller panel). Shows the products of one business, what each one is missing,
// and lets the seller publish one product or the whole pending catalog.
// Route: /catalogo
export default function CatalogPage() {
  const navigate = useNavigate();
  const { establishments, loading: loadingEstablishments, error: establishmentsError, retry } =
    useOwnEstablishments();

  const [chosenId, setChosenId] = useState('');
  const establishmentId = chosenId || establishments[0]?._id || '';

  const [filter, setFilter] = useState<Filter>('todos');
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishingAll, setPublishingAll] = useState(false);
  const [incomplete, setIncomplete] = useState<IncompleteProduct[]>([]);

  // The answer is tagged with the request that produced it, so a stale answer is never shown
  const requestKey = `${establishmentId}:${reloadKey}`;
  const loadingProducts = Boolean(establishmentId) && result?.key !== requestKey;

  useEffect(() => {
    if (!establishmentId) return;
    let cancelled = false;

    listOwnProducts(establishmentId)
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
  }, [establishmentId, requestKey, navigate]);

  const reload = () => setReloadKey((n) => n + 1);

  const products = result && 'productos' in result && result.key === requestKey ? result.productos : [];
  const loadError = result && 'error' in result && result.key === requestKey ? result.error : null;

  const isPending = (p: OwnProduct) => p.estadoPublicacion !== 'publicado';
  const pending = products.filter(isPending);
  const readyCount = pending.filter((p) => p.faltantesParaPublicar.length === 0).length;
  const visible = products.filter((p) =>
    filter === 'pendientes' ? isPending(p) : filter === 'publicados' ? !isPending(p) : true
  );
  const counts: Record<Filter, number> = {
    todos: products.length,
    pendientes: pending.length,
    publicados: products.length - pending.length,
  };

  const handleApiError = (error: unknown) => {
    const parsed = parseApiError(error);
    if (parsed.status === 401) {
      clearSession();
      toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
      navigate('/login', { replace: true });
      return;
    }
    toast.error(parsed.mensaje, {
      description: parsed.errores.length > 0 ? parsed.errores.map((e) => e.mensaje).join(' ') : undefined,
    });
  };

  const handlePublishOne = async (product: OwnProduct) => {
    setPublishingId(product._id);
    try {
      const response = await publishProduct(product._id);
      toast.success(response.mensaje);
      setIncomplete([]);
      reload();
    } catch (error) {
      handleApiError(error);
    } finally {
      setPublishingId(null);
    }
  };

  const handlePublishAll = async () => {
    setPublishingAll(true);
    try {
      const response = await publishCatalog(establishmentId);
      toast.success(response.mensaje, {
        description: `${response.productosPublicados} producto(s) publicados.`,
      });
      setIncomplete([]);
      reload();
    } catch (error) {
      // All or nothing: the backend lists which products are not complete yet
      const list = getIncompleteProducts(error);
      if (list.length > 0) setIncomplete(list);
      handleApiError(error);
    } finally {
      setPublishingAll(false);
    }
  };

  const busy = publishingAll || publishingId !== null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
            Catálogo con IA · Revisión
          </p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Mi catálogo
          </h1>
          <p className="max-w-xl text-base text-mute">
            Revisa tus productos antes de publicarlos. Solo los publicados aparecen en tu mini-tienda.
          </p>
        </div>

        <Link to="/catalogo/manual" className={buttonClasses({ variant: 'accent' })}>
          Agregar producto
        </Link>
      </header>

      {establishmentsError && (
        <Message variant="error" title="No pudimos cargar tus negocios">
          {establishmentsError}{' '}
          <button type="button" onClick={retry} className="font-semibold underline">
            Reintentar
          </button>
        </Message>
      )}

      {!loadingEstablishments && !establishmentsError && establishments.length === 0 && (
        <Message variant="warning" title="Aún no tienes un negocio">
          Para armar tu catálogo primero registra un negocio.{' '}
          <Link to="/establecimientos/registrar" className="font-semibold underline">
            Registrar negocio
          </Link>
        </Message>
      )}

      {establishments.length > 1 && (
        <Select
          label="Negocio"
          className="max-w-sm"
          value={establishmentId}
          onChange={(event) => {
            setChosenId(event.target.value);
            setIncomplete([]);
          }}
          options={establishments.map((item) => ({ value: item._id, label: item.nombre }))}
        />
      )}

      {establishmentId && (
        <>
          {/* Filters + publish all */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label="Filtrar productos" className="flex flex-wrap gap-2">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={cn(
                    'rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
                    filter === item.value
                      ? 'border-brand-ink bg-brand-ink text-on-dark'
                      : 'border-line-border bg-surface-white text-brand-ink hover:bg-surface-chip'
                  )}
                >
                  {item.label} ({counts[item.value]})
                </button>
              ))}
            </div>

            <Button
              variant="primary"
              loading={publishingAll}
              disabled={busy || pending.length === 0}
              onClick={() => void handlePublishAll()}
            >
              Publicar catálogo
            </Button>
          </div>

          {pending.length > 0 && (
            <p className="text-sm text-mute">
              {readyCount} de {pending.length} producto(s) pendientes están listos para publicar.
            </p>
          )}

          {/* "Publish catalog" is all or nothing: say exactly what blocks it */}
          {incomplete.length > 0 && (
            <Message
              variant="warning"
              title="No se publicó el catálogo"
              onClose={() => setIncomplete([])}
            >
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

          {loadingProducts && <p className="text-sm text-mute">Cargando productos…</p>}

          {!loadingProducts && !loadError && products.length === 0 && (
            <Message variant="info" title="Aún no hay productos en este catálogo">
              Agrega tu primer producto para empezar.{' '}
              <Link to="/catalogo/manual" className="font-semibold underline">
                Agregar producto
              </Link>
            </Message>
          )}

          {!loadingProducts && products.length > 0 && visible.length === 0 && (
            <p className="text-sm text-mute">No hay productos en esta vista.</p>
          )}

          {visible.length > 0 && (
            <ul className="flex flex-col gap-3">
              {visible.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  publishing={publishingId === product._id}
                  busy={busy}
                  onPublish={(item) => void handlePublishOne(item)}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
