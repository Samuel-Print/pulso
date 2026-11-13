import { useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { SellerSidebar } from '../components/Sellersidebar';
import type { Usuario } from '../../auth/services/authApi';
import { clearSession, getSession, updateSessionUser } from '../../auth/services/authStorage';
import { esAdministrador, tieneAccesoAlPanel } from '../../auth/utils/roles';
import type { PanelContext } from './usePanel';

// Layout of the panel area: side menu on the left and the page on the right.
// It also protects the area: without a seller/admin session the user goes back to the login
export function SellerLayout() {
  const navigate = useNavigate();
  const [negocioActivoId, setNegocioActivoId] = useState<string>();
  // The session lives in state so the sidebar updates when the user edits their data
  const [session, setSession] = useState(getSession);

  // No session, or a role without access to the panel: back to the login
  if (!session || !tieneAccesoAlPanel(session.usuario.rol)) {
    return <Navigate to="/login" replace />;
  }

  // Administrators have their own area (with the statistics entry in its menu)
  if (esAdministrador(session.usuario.rol)) {
    return <Navigate to="/admin/estadisticas" replace />;
  }

  const handleLogout = () => {
    clearSession();
    navigate('/login', { replace: true });
  };

  // Saves the changes in the browser and refreshes the state (the sidebar shows the new name)
  const actualizarUsuario = (cambios: Partial<Usuario>) => {
    updateSessionUser(cambios);
    setSession(getSession());
  };

  const contexto: PanelContext = { usuario: session.usuario, actualizarUsuario };

  // TODO: replace with the real businesses of the seller once the backend exposes them
  const negocios = [{ id: '1', nombre: 'Mi negocio', estado: 'normal' as const }];

  return (
    <div className="flex min-h-screen flex-1">
      {/* The sidebar uses h-full, which only works if its parent has a real height.
          This wrapper is exactly as tall as the screen and stays in place while the page scrolls */}
      <div className="sticky top-0 h-screen shrink-0">
        <SellerSidebar
          negocios={negocios}
          negocioActivoId={negocioActivoId}
          onSelectNegocio={setNegocioActivoId}
          nombreUsuario={session.usuario.nombreCompleto}
          onLogout={handleLogout}
          className="overflow-y-auto"
        />
      </div>

      {/* min-w-0 lets the content shrink instead of overflowing next to the sidebar */}
      <main className="min-w-0 flex-1 p-6">
        <Outlet context={contexto} />
      </main>
    </div>
  );
}

export default SellerLayout;