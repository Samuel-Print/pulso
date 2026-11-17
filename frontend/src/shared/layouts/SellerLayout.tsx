import { useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { SellerSidebar } from '../components/Sellersidebar';
import type { Usuario } from '../../auth/services/authApi';
import { clearSession, getSession, updateSessionUser } from '../../auth/services/authStorage';
import { esAdministrador, tieneAccesoAlPanel } from '../../auth/utils/roles';
import { useOwnEstablishments } from '../../catalog/hooks/useOwnEstablishments';
import type { PanelContext } from './usePanel';

// Layout of the panel area: side menu on the left and the page on the right.
// It also protects the area: without a seller/admin session the user goes back to the login
export function SellerLayout() {
  const navigate = useNavigate();
  const [negocioElegidoId, setNegocioElegidoId] = useState('');
  // The session lives in state so the sidebar updates when the user edits their data
  const [session, setSession] = useState(getSession);

  const tieneAcceso = Boolean(session && tieneAccesoAlPanel(session.usuario.rol));

  // Real businesses of the seller. The request is skipped when there is no valid session
  const {
    establishments,
    loading: cargandoNegocios,
    error: errorNegocios,
    retry: recargarNegocios,
  } = useOwnEstablishments(tieneAcceso);

  // No session, or a role without access to the panel: back to the login
  if (!session || !tieneAcceso) {
    return <Navigate to="/login" replace />;
  }

  // If nothing was chosen yet (or the chosen one disappeared), the first business is the active one
  const negocioActivoId =
    establishments.find((item) => item._id === negocioElegidoId)?._id ?? establishments[0]?._id ?? '';

  const handleLogout = () => {
    clearSession();
    navigate('/login', { replace: true });
  };

  // Saves the changes in the browser and refreshes the state (the sidebar shows the new name)
  const actualizarUsuario = (cambios: Partial<Usuario>) => {
    updateSessionUser(cambios);
    setSession(getSession());
  };

  const contexto: PanelContext = {
    usuario: session.usuario,
    actualizarUsuario,
    negocios: establishments,
    negocioActivoId,
    cargandoNegocios,
    errorNegocios,
    recargarNegocios,
  };

  const negociosSidebar = establishments.map((item) => ({
    id: item._id,
    nombre: item.nombre,
    estado: item.estadoNegocio,
  }));

  // The administrator sees the admin menu; the seller keeps the seller menu
  const esAdmin = esAdministrador(session.usuario.rol);

  return (
    <div className="flex min-h-screen flex-1">
      {/* The sidebar uses h-full, which only works if its parent has a real height.
          This wrapper is exactly as tall as the screen and stays in place while the page scrolls */}
      <div className="sticky top-0 h-screen shrink-0">
        {esAdmin ? (
          <AdminSidebar
            nombreUsuario={session.usuario.nombreCompleto}
            onLogout={handleLogout}
            className="overflow-y-auto"
          />
        ) : (
          <SellerSidebar
            negocios={negociosSidebar}
            negocioActivoId={negocioActivoId}
            onSelectNegocio={setNegocioElegidoId}
            nombreUsuario={session.usuario.nombreCompleto}
            onLogout={handleLogout}
            className="overflow-y-auto"
          />
        )}
      </div>

      {/* min-w-0 lets the content shrink instead of overflowing next to the sidebar */}
      <main className="min-w-0 flex-1 p-6">
        <Outlet context={contexto} />
      </main>
    </div>
  );
}

export default SellerLayout;