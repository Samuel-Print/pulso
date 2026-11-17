import { api } from '../../shared/services/api';
import type { Account, AccountCounts, AccountFilter } from '../types';

// account.status.routes.js está montado en app.js como /api/users (solo administrador).
// El cliente `api` ya incluye "/api" y manda el token, igual que establishmentService.ts
const ACCOUNTS_URL = '/users';

// Filters sent to the API. The server filters and paginates, so the page only asks for what it shows
export interface ListAccountsParams {
  // Free text: matches the name or the email
  q?: string;
  // Account state: all, active or disabled
  estado?: AccountFilter;
  // Page number, starting at 1
  page?: number;
  // Accounts per page
  limit?: number;
}

// What the page needs to draw the list, the pagination and the counters of the chips
export interface AccountsResult {
  cuentas: Account[];
  // Total accounts matching the search and the filter (not only the ones in this page)
  total: number;
  counts: AccountCounts;
}

// Todas las cuentas, habilitadas y deshabilitadas (solo administrador)
// Now it returns one page at a time. The AbortSignal cancels the request
// when the page asks for something newer (e.g. while the person is typing)
export async function listAccounts(
  { q, estado, page, limit }: ListAccountsParams = {},
  signal?: AbortSignal
): Promise<AccountsResult> {
  const { data } = await api.get<Partial<AccountsResult>>(ACCOUNTS_URL, {
    // An empty search is not sent at all
    params: { q: q || undefined, estado, page, limit },
    signal
  });

  const cuentas = data.cuentas ?? [];

  return {
    cuentas,
    // Fallbacks keep the page working if the API does not send these fields yet.
    // They are only correct when the API returns every account in one response
    total: data.total ?? cuentas.length,
    counts: data.counts ?? {
      todas: cuentas.length,
      activas: cuentas.filter((account) => account.activo).length,
      deshabilitadas: cuentas.filter((account) => !account.activo).length
    }
  };
}

// Habilita o deshabilita una cuenta. No se borra nada: solo cambia el campo "activo"
export async function setAccountEnabled(id: string, enabled: boolean): Promise<void> {
  await api.patch(`${ACCOUNTS_URL}/${id}/${enabled ? 'habilitar' : 'deshabilitar'}`);
}