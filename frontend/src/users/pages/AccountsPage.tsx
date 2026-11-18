import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Message } from '../../shared/components';
import { Pagination } from '../../shared/components/Pagination';
import { SearchIcon } from '../../shared/components/icons';
import { usePanel } from '../../shared/layouts/usePanel';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { AccountsTable } from '../components/AccountsTable';
import { DisableAccountModal } from '../components/DisableAccountModal';
import { listAccounts, setAccountEnabled } from '../services/accountsService';
import type { Account, AccountCounts, AccountFilter } from '../types';

// Accounts shown per page
const PAGE_SIZE = 10;
const SEARCH_DELAY_MS = 300;

const FILTERS: { value: AccountFilter; label: string }[] = [
  { value: 'todas', label: 'Todas' },
  { value: 'activas', label: 'Activas' },
  { value: 'deshabilitadas', label: 'Deshabilitadas' }
];

// Last page received from the API. "key" says which combination of search, filter and page it answers
interface Data {
  key: string;
  items: Account[];
  total: number;
  counts: AccountCounts;
}

interface Failure {
  key: string;
  mensaje: string;
}

// Administración de cuentas: filtrar por estado, buscar, paginar, habilitar y deshabilitar.
// El servidor filtra y pagina (igual que Explorar negocios). Ruta: /admin/cuentas (solo administrador)
export default function AccountsPage() {
  const navigate = useNavigate();
  const { usuario } = usePanel();

  const [search, setSearch] = useState('');
  // The API is asked only after the person stops typing
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState<AccountFilter>('todas');
  // Page shown (starts at 1 and goes back to 1 every time the search or the filter changes)
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  // Cuenta que espera la confirmación para deshabilitarse
  const [toDisable, setToDisable] = useState<Account | null>(null);
  // Cuenta cuya petición está en curso
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      // A new search always starts from the first page
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const key = useMemo(
    () => JSON.stringify([debouncedSearch, filter, page, attempt]),
    [debouncedSearch, filter, page, attempt]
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

  // Page of the current combination of search, filter and page
  useEffect(() => {
    const controller = new AbortController();

    listAccounts({ q: debouncedSearch, estado: filter, page, limit: PAGE_SIZE }, controller.signal)
      .then((result) => {
        // The page no longer exists (e.g. the last account of the last page was disabled
        // while "Activas" was selected): go to the last page that still has accounts
        if (result.cuentas.length === 0 && result.total > 0 && page > 1) {
          setPage(Math.ceil(result.total / PAGE_SIZE));
          return;
        }
        setData({ key, items: result.cuentas, total: result.total, counts: result.counts });
        setFailure(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setFailure({ key, mensaje: handleError(error) });
      });

    return () => controller.abort();
    // handleError only uses navigate, which is stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const currentFailure = failure && failure.key === key ? failure.mensaje : null;
  // First load: nothing to show yet. Later loads keep the previous page visible (dimmed)
  const firstLoad = data === null && !currentFailure;
  const refreshing = data !== null && data.key !== key && !currentFailure;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const counts = data?.counts;

  const changeFilter = (value: AccountFilter) => {
    setFilter(value);
    setPage(1);
  };

  const retry = () => setAttempt((n) => n + 1);

  const applyEnabled = async (account: Account, enabled: boolean) => {
    setPendingId(account.id);
    try {
      await setAccountEnabled(account.id, enabled);
      // The row changes right away; the list is asked again because the filter, the page
      // and the counters of the chips depend on the server
      setData((old) =>
        old ? { ...old, items: old.items.map((item) => (item.id === account.id ? { ...item, activo: enabled } : item)) } : old
      );
      toast.success(enabled ? 'Cuenta habilitada' : 'Cuenta deshabilitada', { description: account.nombreCompleto });
      retry();
    } catch (error) {
      const mensaje = handleError(error);
      const status = parseApiError(error).status;

      if (status === 401) {
        toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
        return;
      }

      toast.error(mensaje);
      // 409 = ya estaba en ese estado (otro administrador lo cambió): se muestra lo que hay guardado
      if (status === 409 || status === 404) retry();
    } finally {
      setPendingId(null);
      setToDisable(null);
    }
  };

  // Habilitar es inmediato; deshabilitar impide que la persona inicie sesión, así que pide confirmación
  const handleToggle = (account: Account, enabled: boolean) => {
    if (enabled) void applyEnabled(account, true);
    else setToDisable(account);
  };

  const emptyMessage = debouncedSearch
    ? 'No encontramos cuentas con esa búsqueda.'
    : filter === 'deshabilitadas'
      ? 'No hay cuentas deshabilitadas.'
      : filter === 'activas'
        ? 'No hay cuentas activas.'
        : 'Aún no hay cuentas.';

  return (
    // "italic" follows the typography of the other panel screens (same as "Mi cuenta")
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-1 py-2 italic text-brand-ink md:px-6 md:py-4">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs uppercase tracking-[0.15em] text-mute">Administración · Cuentas</p>
        <h1 className="font-display text-5xl leading-none font-bold tracking-tighter">Cuentas</h1>
        <p className="max-w-xl text-lg text-mute">Habilita o deshabilita las cuentas de vendedores y administradores.</p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2.5">
          {FILTERS.map(({ value, label }) => {
            const active = filter === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => changeFilter(value)}
                className={cn(
                  'rounded-full px-5 py-2.5 text-sm font-semibold transition-colors',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
                  active ? 'bg-brand-ink text-on-dark' : 'bg-surface-chip text-brand-ink hover:bg-line-default'
                )}
              >
                {label} {counts && <span className="tabular-nums">{counts[value]}</span>}
              </button>
            );
          })}
        </div>

        <div role="search" className="relative w-full sm:w-80">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mute" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            maxLength={60}
            placeholder="Buscar por nombre o correo"
            aria-label="Buscar por nombre o correo"
            className="h-11 w-full rounded-xl border border-line-border bg-surface-white pl-11 pr-4 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
          />
        </div>
      </div>

      {firstLoad && <AccountsSkeleton />}

      {currentFailure && (
        <div className="flex flex-col items-start gap-3">
          <Message variant="error" className="w-full">
            {currentFailure}
          </Message>
          <Button variant="secondary" onClick={retry}>
            Reintentar
          </Button>
        </div>
      )}

      {data && !currentFailure && (
        <>
          <div aria-busy={refreshing} className={cn('transition-opacity', refreshing && 'opacity-60')}>
            <AccountsTable
              accounts={items}
              currentUserId={usuario.id}
              pendingId={pendingId}
              onToggle={handleToggle}
              emptyMessage={emptyMessage}
            />
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} itemLabel={['cuenta', 'cuentas']} />
        </>
      )}

      <DisableAccountModal
        account={toDisable}
        loading={pendingId !== null}
        onCancel={() => setToDisable(null)}
        onConfirm={(account) => void applyEnabled(account, false)}
      />
    </div>
  );
}

// Marcadores grises con la forma de la tabla mientras cargan las cuentas
function AccountsSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse overflow-hidden rounded-2xl border border-line-default bg-surface-white">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="flex items-center gap-4 border-t border-line-subtle px-6 py-5 first:border-t-0">
          <div className="size-12 rounded-full bg-surface-chip" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-40 rounded bg-surface-chip" />
            <div className="h-3 w-28 rounded bg-surface-chip" />
          </div>
          <div className="h-9 w-32 rounded-full bg-surface-chip" />
        </div>
      ))}
    </div>
  );
}