import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Message } from '../../shared/components';
import { ArrowRightIcon, SearchIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { ExploreBusinessesCards } from '../components/ExploreBusinessesCards';
import { ExploreBusinessesTable } from '../components/ExploreBusinessesTable';
import { ExploreFilterSelect } from '../components/ExploreFilterSelect';
import { ExploreViewToggle } from '../components/ExploreViewToggle';
import type { ExploreView } from '../components/ExploreViewToggle';
import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_OPTIONS, ZONE_OPTIONS } from '../constants';
import { exploreBusinesses, listCategoryOptions } from '../services/establishmentService';
import type { Category, ExploreBusiness } from '../types';

const PAGE_SIZE = 8;
const SEARCH_DELAY_MS = 300;

// Result of the request made for one combination of filters and page. "key" says which one it answers,
// so while the current key has no result yet the list is loading (no need to set "loading" by hand)
type Result = { key: string; items: ExploreBusiness[]; total: number } | { key: string; error: string };

interface Filters {
  categoria: string;
  zona: string;
  estadoAtencion: string;
  estadoNegocio: string;
}

const NO_FILTERS: Filters = { categoria: '', zona: '', estadoAtencion: '', estadoNegocio: '' };

// The chosen view (table or cards) is remembered in the browser
const VIEW_KEY = 'pulso_explore_view';

function readStoredView(): ExploreView {
  try {
    return localStorage.getItem(VIEW_KEY) === 'cards' ? 'cards' : 'table';
  } catch {
    return 'table';
  }
}

// Every enabled business of the platform, for other merchants to get to know. Read only: no edit, no disable.
// Route: /explorar
export default function ExploreBusinessesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  // The API is asked only after the person stops typing
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  // Page shown (starts at 1 and goes back to 1 every time the search or a filter changes)
  const [page, setPage] = useState(1);
  // How the businesses are drawn: table (default) or cards
  const [view, setView] = useState<ExploreView>(readStoredView);

  const changeView = (next: ExploreView) => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Without storage the choice just is not remembered
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      // A new search always starts from the first page
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  // The category filter is a nice-to-have: if it fails, the list still works without it
  useEffect(() => {
    let cancelled = false;
    listCategoryOptions()
      .then((list) => {
        if (!cancelled) setCategories(list);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const { categoria, zona, estadoAtencion, estadoNegocio } = filters;
  const key = useMemo(
    () => JSON.stringify([debouncedSearch, categoria, zona, estadoAtencion, estadoNegocio, page, attempt]),
    [debouncedSearch, categoria, zona, estadoAtencion, estadoNegocio, page, attempt]
  );

  // Handles an expired session in the same way as the other panel pages
  const handleError = (error: unknown): string => {
    const parsed = parseApiError(error);
    if (parsed.status === 401) {
      clearSession();
      navigate('/login', { replace: true });
    }
    return parsed.mensaje;
  };

  // Page of the current combination of filters
  useEffect(() => {
    const controller = new AbortController();

    exploreBusinesses(
      { q: debouncedSearch, categoria, zona, estadoAtencion, estadoNegocio, page, limit: PAGE_SIZE },
      controller.signal
    )
      .then((data) => setResult({ key, items: data.establecimientos, total: data.total }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setResult({ key, error: handleError(error) });
      });

    return () => controller.abort();
    // handleError only uses navigate, which is stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const current = result && result.key === key ? result : null;
  const loading = current === null;
  const failure = current && 'error' in current ? current.error : null;
  const items = current && 'items' in current ? current.items : [];
  const total = current && 'items' in current ? current.total : 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasActiveFilters = debouncedSearch !== '' || Object.values(filters).some(Boolean);
  const firstShown = items.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = (page - 1) * PAGE_SIZE + items.length;

  const setFilter = (name: keyof Filters) => (value: string) => {
    setFilters((old) => ({ ...old, [name]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setFilters(NO_FILTERS);
    setPage(1);
  };

  const retry = () => setAttempt((n) => n + 1);

  const emptyMessage = hasActiveFilters
    ? 'No encontramos negocios con esos filtros.'
    : 'Todavía no hay negocios registrados.';

  const categoryOptions = categories.map((item) => ({ value: item.id, label: item.nombre }));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">Explorar negocios</p>
        <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
          Explorar negocios
        </h1>
        <p className="max-w-xl text-base text-mute">
          Conoce a otros negocios de Pereira. Búscalos y filtra por categoría, zona o estado.
        </p>
      </header>

      <div role="search" className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={60}
            placeholder="Buscar por nombre…"
            aria-label="Buscar negocios por nombre"
            className="h-11 w-full rounded-full border border-line-border bg-surface-white pl-11 pr-4 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
          />
        </div>

        <ExploreFilterSelect
          label="Categoría"
          allLabel="Todas"
          value={categoria}
          options={categoryOptions}
          onChange={setFilter('categoria')}
        />
        <ExploreFilterSelect
          label="Zona"
          allLabel="Todas"
          value={zona}
          options={ZONE_OPTIONS}
          onChange={setFilter('zona')}
        />
        <ExploreFilterSelect
          label="Atención"
          allLabel="Todas"
          value={estadoAtencion}
          options={ATTENTION_STATUS_OPTIONS}
          onChange={setFilter('estadoAtencion')}
        />
        <ExploreFilterSelect
          label="Estado del negocio"
          allLabel="Todos"
          value={estadoNegocio}
          options={BUSINESS_STATUS_OPTIONS}
          onChange={setFilter('estadoNegocio')}
        />

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-full px-3 py-2 text-sm font-semibold text-brand-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
          >
            Limpiar filtros
          </button>
        )}

        {/* Table / cards: pushed to the right of the row */}
        <ExploreViewToggle value={view} onChange={changeView} className="sm:ml-auto" />
      </div>

      {loading && <ExploreSkeleton view={view} />}

      {failure && (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {failure}
          </Message>
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </div>
      )}

      {current && !failure && (
        <>
          {view === 'table' ? (
            <ExploreBusinessesTable
              businesses={items}
              onView={(business) => navigate(`/explorar/${business.id}`)}
              emptyMessage={emptyMessage}
            />
          ) : (
            <ExploreBusinessesCards
              businesses={items}
              onView={(business) => navigate(`/explorar/${business.id}`)}
              emptyMessage={emptyMessage}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-mute" aria-live="polite">
              {total === 0
                ? 'Sin resultados'
                : `Mostrando ${firstShown}–${lastShown} de ${total} ${total === 1 ? 'negocio' : 'negocios'} · ordenados por última actualización`}
            </p>

            {totalPages > 1 && (
              <nav aria-label="Paginación" className="flex items-center gap-3">
                <PageArrow direction="prev" disabled={page <= 1} onClick={() => setPage(page - 1)} />
                <span className="font-mono text-xs text-mute">
                  Página {page} de {totalPages}
                </span>
                <PageArrow direction="next" disabled={page >= totalPages} onClick={() => setPage(page + 1)} />
              </nav>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Gray placeholders with the shape of the chosen view while the businesses load
function ExploreSkeleton({ view }: { view: ExploreView }) {
  if (view === 'cards') {
    return (
      <ul aria-hidden="true" className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((card) => (
          <li key={card} className="flex flex-col gap-4 rounded-2xl border border-line-default bg-surface-white p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="h-6 w-32 rounded-full bg-surface-chip" />
              <div className="h-3 w-16 rounded bg-surface-chip" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-5 w-3/4 rounded bg-surface-chip" />
              <div className="h-3 w-1/3 rounded bg-surface-chip" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="h-8 rounded bg-surface-chip" />
              <div className="h-8 rounded bg-surface-chip" />
            </div>
            <div className="h-10 w-full rounded-full bg-surface-chip" />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="animate-pulse overflow-hidden rounded-2xl border border-line-default bg-surface-white"
    >
      <div className="h-11 bg-surface-chip" />
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-6 border-t border-line-subtle px-6 py-5 first:border-t-0">
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-40 rounded bg-surface-chip" />
            <div className="h-3 w-28 rounded bg-surface-chip" />
          </div>
          <div className="h-4 w-28 rounded bg-surface-chip" />
          <div className="h-6 w-32 rounded-full bg-surface-chip" />
          <div className="h-9 w-24 rounded-full bg-surface-chip" />
        </div>
      ))}
    </div>
  );
}

// Round arrow button of the pagination
function PageArrow({
  direction,
  disabled,
  onClick
}: {
  direction: 'prev' | 'next';
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 'prev' ? 'Página anterior' : 'Página siguiente'}
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-full border border-line-border bg-surface-white text-brand-ink transition-colors',
        'hover:bg-surface-chip disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-surface-white',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent'
      )}
    >
      <ArrowRightIcon className={cn('size-4', direction === 'prev' && 'rotate-180')} />
    </button>
  );
}