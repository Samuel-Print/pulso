import { esAdministrador } from '../../auth/utils/roles';
import { cn } from '../../shared/utils/cn';
import type { Account } from '../types';

interface AccountsTableProps {
  accounts: Account[];
  // Id del administrador conectado: su cuenta no se puede deshabilitar a sí misma
  currentUserId: string;
  // Id de la cuenta cuya petición está en curso (su botón queda bloqueado)
  pendingId: string | null;
  // Se presionó el botón: la página decide si pide confirmación antes
  onToggle: (account: Account, enabled: boolean) => void;
  emptyMessage: string;
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

const businessesLabel = (total: number) => `${total} ${total === 1 ? 'negocio' : 'negocios'}`;

const actionButton = cn(
  'inline-flex h-10 min-w-32 items-center justify-center rounded-full border border-line-border bg-surface-white px-5',
  'text-sm font-semibold text-brand-ink transition-colors hover:bg-surface-chip',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-surface-white'
);

// Listado de cuentas. Las deshabilitadas siguen en la lista (texto atenuado)
// porque el administrador debe poder habilitarlas de nuevo
export function AccountsTable({ accounts, currentUserId, pendingId, onToggle, emptyMessage }: AccountsTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line-default bg-surface-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-170 border-collapse text-left">
          <caption className="sr-only">Cuentas de vendedores y administradores</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Persona</th>
              <th scope="col">Rol</th>
              <th scope="col">Negocios</th>
              <th scope="col">Estado</th>
              <th scope="col">Acción</th>
            </tr>
          </thead>

          <tbody>
            {accounts.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-sm text-mute">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              accounts.map((account) => {
                const { id, nombreCompleto, correo, rol, negocios, activo } = account;
                const isSelf = id === currentUserId;

                return (
                  <tr
                    key={id}
                    className={cn(
                      'border-t border-line-subtle text-sm first:border-t-0',
                      activo ? 'text-body' : 'text-mute'
                    )}
                  >
                    <th scope="row" className="py-4 pl-6 pr-5 text-left font-normal">
                      <div className="flex items-center gap-4">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-chip text-base font-semibold',
                            activo ? 'text-brand-ink' : 'text-mute'
                          )}
                        >
                          {initials(nombreCompleto)}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={cn(
                              'truncate font-display text-base font-bold',
                              activo ? 'text-brand-ink' : 'text-mute'
                            )}
                          >
                            {nombreCompleto}
                          </p>
                          <p className="truncate text-sm text-mute">{correo}</p>
                        </div>
                      </div>
                    </th>

                    <td className="px-5 py-4">{esAdministrador(rol) ? 'Administrador' : 'Vendedor'}</td>

                    <td className="px-5 py-4 whitespace-nowrap text-mute">
                      {negocios !== undefined ? businessesLabel(negocios) : ''}
                    </td>

                    <td className="px-5 py-4">
                      <span className="flex items-center gap-2.5 font-semibold">
                        <span
                          aria-hidden="true"
                          className={cn('size-2.5 shrink-0 rounded-full', activo ? 'bg-status-normal' : 'bg-status-cerrado')}
                        />
                        {activo ? 'Activa' : 'Deshabilitada'}
                      </span>
                    </td>

                    <td className="py-4 pl-5 pr-6 text-right">
                      <button
                        type="button"
                        disabled={pendingId === id || (isSelf && activo)}
                        onClick={() => onToggle(account, !activo)}
                        aria-label={`${activo ? 'Deshabilitar' : 'Habilitar'} la cuenta de ${nombreCompleto}`}
                        title={isSelf && activo ? 'No puedes deshabilitar tu propia cuenta' : undefined}
                        className={actionButton}
                      >
                        {activo ? 'Deshabilitar' : 'Habilitar'}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}