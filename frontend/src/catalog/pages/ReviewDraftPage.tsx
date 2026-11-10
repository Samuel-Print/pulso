import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Message } from '../../shared/components';
import { usePanel } from '../../shared/layouts/usePanel';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { DraftProductCard } from '../components/DraftProductCard';
import type { CardSaveStatus } from '../components/DraftProductCard';
import { DraftStatusPanel } from '../components/DraftStatusPanel';
import type { DraftStep } from '../components/DraftStatusPanel';
import { ProductCardSkeleton } from '../components/ProductCard';
import { useProductCategories } from '../hooks/useProductCategories';
import { getIncompleteProducts, listOwnProducts, publishCatalog } from '../services/catalogService';
import type { IncompleteProduct, MissingField, OwnProduct, Product } from '../types';
import { describeMissing } from '../utils';

type LoadState =
  | { status: 'loading'; key: string }
  | { status: 'ready'; key: string; products: OwnProduct[] }
  | { status: 'error'; key: string; mensaje: string };

// "Revisa tu borrador": the seller corrects the products one by one and publishes them. Works for products written by hand and for the ones proposed by the AI.
// The business is the one selected in the sidebar.
// Route: /catalogo/borrador
export default function ReviewDraftPage() {
  const navigate = useNavigate();
  const { negocios, negocioActivoId, cargandoNegocios } = usePanel();
  const negocio = negocios.find((item) => item._id === negocioActivoId);
  const { categories, error: categoriesError, retry: retryCategories } = useProductCategories();

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);
  const [saveStatus, setSaveStatus] = useState<Record<string, CardSaveStatus>>({});
  const [publishing, setPublishing] = useState(false);
  const [incomplete, setIncomplete] = useState<IncompleteProduct[]>([]);

  const requestKey = `${negocioActivoId}:${reloadKey}`;

  useEffect(() => {
    if (!negocioActivoId) return;
    let cancelled = false;

    listOwnProducts(negocioActivoId)
      .then((response) => {
        if (!cancelled) setState({ status: 'ready', key: requestKey, products: response.productos });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setState({ status: 'error', key: requestKey, mensaje: parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [negocioActivoId, requestKey, navigate]);

  const loading = Boolean(negocioActivoId) && state?.key !== requestKey;
  const products = state?.status === 'ready' && state.key === requestKey ? state.products : [];
  const loadError = state?.status === 'error' && state.key === requestKey ? state.mensaje : null;

  // Only what is not published yet is part of the draft
  const drafts = products.filter((item) => item.estadoPublicacion !== 'publicado');
  const incompleteCount = drafts.filter((item) => item.faltantesParaPublicar.length > 0).length;
  const step: DraftStep = incompleteCount === 0 ? 'publicar' : 'revisar';
  const busy = Object.values(saveStatus).some((value) => value === 'pending' || value === 'saving');

  const reload = () => setReloadKey((n) => n + 1);

  const handleStatus = useCallback((id: string, status: CardSaveStatus) => {
    setSaveStatus((current) => (current[id] === status ? current : { ...current, [id]: status }));
  }, []);

  // The backend answers with the saved product, so the page knows what is still missing
  const handleSaved = useCallback((saved: Product, missing: MissingField[]) => {
    setState((current) =>
      current?.status === 'ready'
        ? {
            ...current,
            products: current.products.map((item) =>
              item._id === saved._id ? { ...item, ...saved, faltantesParaPublicar: missing } : item
            ),
          }
        : current
    );
  }, []);

  // Publishing errors: expired session, incomplete products or any other error
  const handleActionError = (error: unknown) => {
    const list = getIncompleteProducts(error);
    if (list.length > 0) setIncomplete(list);
    const parsed = parseApiError(error);
    if (parsed.status === 401) {
      clearSession();
      toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
      navigate('/login', { replace: true });
      return;
    }
    toast.error(parsed.mensaje);
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const response = await publishCatalog(negocioActivoId);
      toast.success(response.mensaje, { description: `${response.productosPublicados} producto(s) publicados.` });
      navigate('/catalogo');
    } catch (error) {
      handleActionError(error);
      setPublishing(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
            {negocio ? `${negocio.nombre} · ` : ''}Catálogo con IA · Borrador
          </p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Revisa tu borrador
          </h1>
          <p className="max-w-xl text-base text-mute">
            Corrige lo que quieras: nada se publica hasta que lo publiques tú.
          </p>
        </div>

        <Link to="/catalogo" className={buttonClasses({ variant: 'secondary' })}>
          Guardar y seguir después
        </Link>
      </header>

      {!cargandoNegocios && negocios.length === 0 && (
        <Message variant="warning" title="Aún no tienes un negocio">
          Para armar tu catálogo primero registra un negocio.{' '}
          <Link to="/establecimientos/registrar" className="font-semibold underline">
            Registrar negocio
          </Link>
        </Message>
      )}

      {loadError && (
        <Message variant="error" title="No pudimos cargar tu borrador">
          {loadError}{' '}
          <button type="button" onClick={reload} className="font-semibold underline">
            Reintentar
          </button>
        </Message>
      )}

      {categoriesError && (
        <Message variant="warning" title="No pudimos cargar las categorías">
          {categoriesError}{' '}
          <button type="button" onClick={retryCategories} className="font-semibold underline">
            Reintentar
          </button>
        </Message>
      )}

      {incomplete.length > 0 && (
        <Message variant="warning" title="Aún no se puede publicar" onClose={() => setIncomplete([])}>
          <ul className="list-disc pl-5">
            {incomplete.map((item) => (
              <li key={item.id}>
                <strong>{item.nombre}</strong>: falta {describeMissing(item.errores)}
              </li>
            ))}
          </ul>
        </Message>
      )}

      {loading && (
        <ul aria-label="Cargando borrador" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </ul>
      )}

      {!loading && !loadError && negocioActivoId && drafts.length === 0 && (
        <Message variant="info" title="No tienes productos por revisar">
          Todo lo que registraste ya está publicado, o aún no hay productos.{' '}
          <Link to="/catalogo/manual" className="font-semibold underline">
            Agregar a mano
          </Link>
        </Message>
      )}

      {!loading && drafts.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
          <ul className="flex min-w-0 flex-col gap-4">
            {drafts.map((product, index) => (
              <DraftProductCard
                key={product._id}
                product={product}
                index={index}
                categories={categories}
                onSaved={handleSaved}
                onStatusChange={handleStatus}
              />
            ))}
          </ul>

          <DraftStatusPanel
            step={step}
            total={drafts.length}
            incompleteCount={incompleteCount}
            busy={busy}
            publishing={publishing}
            onPublish={() => void handlePublish()}
          />
        </div>
      )}
    </div>
  );
}
