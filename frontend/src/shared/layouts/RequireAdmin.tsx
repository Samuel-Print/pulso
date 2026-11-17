import { Navigate, Outlet } from 'react-router-dom';
import { esAdministrador } from '../../auth/utils/roles';
import { usePanel } from './usePanel';

// Protege las rutas /admin/*: un vendedor que escriba la URL vuelve a su panel (la API también lo valida).
// Reenvía el contexto de SellerLayout para que usePanel() siga funcionando en las páginas hijas
export function RequireAdmin() {
  const contexto = usePanel();

  if (!esAdministrador(contexto.usuario.rol)) {
    return <Navigate to="/mi-pulso" replace />;
  }

  return <Outlet context={contexto} />;
}

export default RequireAdmin;