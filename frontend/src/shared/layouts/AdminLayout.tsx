import { useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import type { Usuario } from '../../auth/services/authApi';
import { clearSession, getSession, updateSessionUser } from '../../auth/services/authStorage';
import { esAdministrador, tieneAccesoAlPanel } from '../../auth/utils/roles';
import type { PanelContext } from './usePanel';

// Layout of the administrator area: side menu on the left and the page on the right.
// It also protects the area: only an administrator session gets in
export function AdminLayout() {
  const navigate = useNavigate();
  // The session lives in state so the sidebar updates when the user edits their data
  const [session, setSession] = useState(getSession);

  // No session: back to the login
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  // A seller (or any other panel role) has no access to the administrator area
  if (!esAdministrador(session.usuario.rol)) {
    return <Navigate to={tieneAccesoAlPanel(session.usuario.rol) ? '/mi-pulso' : '/login'} replace />;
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

  // Same context the seller panel shares, so the shared pages (e.g. "Mi cuenta") work in both
  const contexto: PanelContext = { usuario: session.usuario, actualizarUsuario };

  return (
    <div className="flex min-h-screen flex-1">
      {/* The sidebar uses h-full, which only works if its parent has a real height.
          This wrapper is exactly as tall as the screen and stays in place while the page scrolls */}
      <div className="sticky top-0 h-screen shrink-0">
        <AdminSidebar
          nombreUsuario={session.usuario.nombreCompleto}
          onLogout={handleLogout}
          className="overflow-y-auto"
        />
      </div>

      {/* min-w-0 lets the content shrink instead of overflowing next to the sidebar.
          Each page sets its own padding, like the design */}
      <main className="min-w-0 flex-1">
        <Outlet context={contexto} />
      </main>
    </div>
  );
}

export default AdminLayout;
