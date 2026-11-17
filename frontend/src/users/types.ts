// Cuenta de usuario tal como la devuelve GET de cuentas (nunca incluye la contraseña)
export interface Account {
  id: string;
  nombreCompleto: string;
  correo: string;
  // 'administrador' | 'vendedor' (la API manda el texto del modelo User)
  rol: string;
  activo: boolean;
  // Cantidad de negocios de la cuenta. Opcional hasta que la API lo entregue
  negocios?: number;
}

export type AccountFilter = 'todas' | 'activas' | 'deshabilitadas';

// Number of accounts for each filter chip (Todas / Activas / Deshabilitadas).
// It is computed by the server over ALL accounts, not only over the current page
export type AccountCounts = Record<AccountFilter, number>;