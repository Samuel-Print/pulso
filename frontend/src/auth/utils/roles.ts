// Role names, compared in lowercase so 'VENDEDOR', 'Vendedor' and 'vendedor' all work.
// TODO: adjust the names to the exact roles your backend sends
const ROLES_ADMIN = ['administrador', 'admin'];
const ROLES_CON_PANEL = ['vendedor', ...ROLES_ADMIN];

// Roles that can enter the panel (SellerLayout) and land on "Mi pulso" after signing in
export function tieneAccesoAlPanel(rol: string): boolean {
  return ROLES_CON_PANEL.includes(rol.toLowerCase());
}

// True for the administrator role
export function esAdministrador(rol: string): boolean {
  return ROLES_ADMIN.includes(rol.toLowerCase());
}