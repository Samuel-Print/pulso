import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Message, Modal } from '../../shared/components';
import { SearchIcon } from '../../shared/components/icons';
import { usePanel } from '../../shared/layouts/usePanel';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { normalizeText } from '../../catalog/utils';
import { OwnBusinessesTable } from '../components/OwnBusinessesTable';
import { listOwnBusinesses, setBusinessEnabled } from '../services/establishmentService';
import type { OwnBusiness } from '../types';

type Filter = 'todos' | 'habilitados' | 'deshabilitados';

type LoadState = { status: 'loading' } | { status: 'error'; mensaje: string } | { status: 'ready' };

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'habilitados', label: 'Habilitados' },
  { value: 'deshabilitados', label: 'Deshabilitados' }
];

// Listing of the seller's businesses: filter by state, search, view, edit, enable and disable.
// Route: /mis-negocios
export default function MyBusinessesPage() {
  const navigate = useNavigate();
  // The sidebar only lists enabled businesses, so it is refreshed after every enable / disable
  const { recargarNegocios } = usePanel();

  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [businesses, setBusinesses] = useState<OwnBusiness[]>([]);
  const [filter, setFilter] = useState<Filter>('todos');
  const [query, setQuery] = useState('');
  // Business waiting for the confirmation to be disabled
  const [toDisable, setToDisable] = useState<OwnBusiness | null>(null);
  // Business whose request is in flight
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    listOwnBusinesses()
      .then((list) => {
        if (cancelled) return;
        setBusinesses(list);
        setLoad({ status: 'ready' });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setLoad({ status: 'error', mensaje: parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, navigate]);

  const reload = () => {
    setLoad({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  const counts: Record<Filter, number> = {
    todos: businesses.length,
    habilitados: businesses.filter((item) => item.activo).length,
    deshabilitados: businesses.filter((item) => !item.activo).length
  };

  const visible = useMemo(() => {
    const needle = normalizeText(query);
    return businesses.filter((item) => {
      if (filter === 'habilitados' && !item.activo) return false;
      if (filter === 'deshabilitados' && item.activo) return false;
      if (!needle) return true;
      return normalizeText(`${item.nombre} ${item.categoria}`).includes(needle);
    });
  }, [businesses, filter, query]);

  const applyEnabled = async (business: OwnBusiness, enabled: boolean) => {
    setPendingId(business._id);
    try {
      await setBusinessEnabled(business._id, enabled);
      setBusinesses((current) =>
        current.map((item) => (item._id === business._id ? { ...item, activo: enabled } : item))
      );
      toast.success(enabled ? 'Negocio habilitado' : 'Negocio deshabilitado', { description: business.nombre });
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
      // 409 = it was already in that state (changed from another tab): show what is really stored
      if (parsed.status === 409 || parsed.status === 404) reload();
    } finally {
      setPendingId(null);
      setToDisable(null);
    }
  };

  // Enabling is harmless and happens right away; disabling hides the business from the map, so it asks first
  const handleToggle = (business: OwnBusiness, enabled: boolean) => {
    if (enabled) void applyEnabled(business, true);
    else setToDisable(business);
  };

  const emptyMessage = query.trim()
    ? 'No encontramos negocios con esa búsqueda.'
    : filter === 'deshabilitados'
      ? 'No tienes negocios deshabilitados.'
      : filter === 'habilitados'
        ? 'No tienes negocios habilitados.'
        : 'Aún no tienes negocios.';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Mi cuenta · Mis negocios</p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Mis negocios
          </h1>
          <p className="max-w-xl text-base text-mute">
            Edítalos, míralos completos o deshabilítalos cuando lo necesites.
          </p>
        </div>

        <Link to="/establecimientos/registrar" className={buttonClasses({ variant: 'accent' })}>
          + Registrar negocio
        </Link>
      </header>

      {load.status === 'loading' && <BusinessesSkeleton />}

      {load.status === 'error' && (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {load.mensaje}
          </Message>
          <Button variant="secondary" onClick={reload}>
            Reintentar
          </Button>
        </div>
      )}

      {load.status === 'ready' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filtrar por estado"
              className="inline-flex rounded-xl bg-surface-chip p-1"
            >
              {FILTERS.map(({ value, label }) => {
                const active = filter === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(value)}
                    className={cn(
                      'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                      active ? 'bg-brand-ink text-on-dark' : 'text-body hover:text-brand-ink'
                    )}
                  >
                    {label} <span className={active ? 'text-soft' : 'text-mute'}>{counts[value]}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mute" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar mis negocios…"
                aria-label="Buscar mis negocios"
                className="h-11 w-full rounded-full border border-line-border bg-surface-white pl-11 pr-4 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
              />
            </div>
          </div>

          <OwnBusinessesTable
            businesses={visible}
            pendingId={pendingId}
            onToggle={handleToggle}
            emptyMessage={emptyMessage}
          />

          <p className="text-sm text-mute">
            Al deshabilitar un negocio deja de aparecer en el listado y en el mapa. Puedes habilitarlo de nuevo
            cuando quieras.
          </p>
        </>
      )}

      <Modal
        open={toDisable !== null}
        onClose={() => setToDisable(null)}
        title={`¿Deshabilitar ${toDisable?.nombre ?? 'este negocio'}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setToDisable(null)} disabled={pendingId !== null}>
              Cancelar
            </Button>
            <Button
              loading={pendingId !== null}
              onClick={() => toDisable && void applyEnabled(toDisable, false)}
            >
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
    </div>
  );
}

// Gray placeholders with the shape of the table while the businesses load
function BusinessesSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse overflow-hidden rounded-2xl border border-line-default bg-surface-white">
      <div className="h-11 bg-surface-chip" />
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex items-center gap-6 border-t border-line-subtle px-6 py-5 first:border-t-0">
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-40 rounded bg-surface-chip" />
            <div className="h-3 w-28 rounded bg-surface-chip" />
          </div>
          <div className="h-4 w-28 rounded bg-surface-chip" />
          <div className="h-6 w-32 rounded-full bg-surface-chip" />
          <div className="h-9 w-48 rounded-full bg-surface-chip" />
        </div>
      ))}
    </div>
  );
}
