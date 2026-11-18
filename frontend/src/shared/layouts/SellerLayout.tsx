import { useEffect, useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../components/AdminSidebar';
import { SellerSidebar } from '../components/Sellersidebar';
import { CloseIcon, MenuIcon } from '../components/icons';
import { cn } from '../utils/cn';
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
  // Mobile and tablet: the sidebar is a drawer that the hamburger button opens
  const [menuAbierto, setMenuAbierto] = useState(false);

  const tieneAcceso = Boolean(session && tieneAccesoAlPanel(session.usuario.rol));

  // Real businesses of the seller. The request is skipped when there is no valid session
  const {
    establishments,
    loading: cargandoNegocios,
    error: errorNegocios,
    retry: recargarNegocios,
  } = useOwnEstablishments(tieneAcceso && !esAdministrador(session?.usuario.rol ?? ''));

  // While the drawer is open: Escape closes it and the page behind does not scroll
  useEffect(() => {
    if (!menuAbierto) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuAbierto(false);
    };
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = overflowPrevio;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuAbierto]);

  // No session, or a role without access to the panel: back to the login
  if (!session || !tieneAcceso) {
    return <Navigate to="/login" replace />;
  }

  // Administrators have their own area (with the statistics entry in its menu)
  if (esAdministrador(session.usuario.rol)) {
    return <Navigate to="/admin/estadisticas" replace />;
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
    seleccionarNegocio: setNegocioElegidoId,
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

  const cerrarMenu = () => setMenuAbierto(false);

  // The same sidebar is used on desktop (fixed column) and on mobile (drawer)
  const sidebar = (
    <>
      {esAdmin ? (
        <AdminSidebar
          negocios={negociosSidebar}
          negocioActivoId={negocioActivoId}
          onSelectNegocio={(id) => {
            setNegocioElegidoId(id);
            cerrarMenu();
          }}
          nombreUsuario={session.usuario.nombreCompleto}
          onLogout={handleLogout}
          className="overflow-y-auto"
        />
      ) : (
        <SellerSidebar
          negocios={negociosSidebar}
          negocioActivoId={negocioActivoId}
          onSelectNegocio={(id) => {
            setNegocioElegidoId(id);
            cerrarMenu();
          }}
          nombreUsuario={session.usuario.nombreCompleto}
          onLogout={handleLogout}
          className="overflow-y-auto"
        />
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-1 flex-col xl:flex-row">
      {/* ---------- Mobile / tablet: top bar with the hamburger button ---------- */}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 bg-brand-night px-4 text-on-dark xl:hidden">
        <button
          type="button"
          onClick={() => setMenuAbierto(true)}
          aria-label="Abrir menú"
          aria-expanded={menuAbierto}
          aria-controls="panel-menu-movil"
          className="-ml-1.5 flex size-10 items-center justify-center rounded-full transition-colors hover:bg-brand-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          <MenuIcon className="size-5" />
        </button>

        <div className="flex items-center gap-2 font-display text-[22px] font-bold">
          <svg width="26" height="17" viewBox="0 0 34 22" fill="none" aria-hidden="true" className="text-brand-accent">
            <path
              d="M1 11h8l3-8 5 16 4-12 2 4h10"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          pulso
        </div>
      </header>

      {/* ---------- Desktop: fixed column. The sidebar uses h-full, which only works if its parent has a real height.
          This wrapper is exactly as tall as the screen and stays in place while the page scrolls ---------- */}
      <div className="sticky top-0 hidden h-screen shrink-0 xl:block">{sidebar}</div>

      {/* ---------- Mobile / tablet: drawer over a dark backdrop ---------- */}
      <div className={cn('fixed inset-0 z-40 xl:hidden', !menuAbierto && 'pointer-events-none')}>
        {/* Clicking the dark area closes the menu */}
        <div
          aria-hidden="true"
          onClick={cerrarMenu}
          className={cn(
            'absolute inset-0 bg-brand-night/60 transition-opacity duration-200 motion-reduce:transition-none',
            menuAbierto ? 'opacity-100' : 'opacity-0'
          )}
        />

        <div
          id="panel-menu-movil"
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          // Following a link closes the drawer (the page changes behind it)
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) cerrarMenu();
          }}
          className={cn(
            'absolute inset-y-0 left-0 h-dvh transition-[transform,visibility] duration-200 motion-reduce:transition-none',
            menuAbierto ? 'visible translate-x-0' : 'invisible -translate-x-full'
          )}
        >
          {sidebar}

          <button
            type="button"
            onClick={cerrarMenu}
            aria-label="Cerrar menú"
            className="absolute top-5 right-3 flex size-9 items-center justify-center rounded-full text-soft transition-colors hover:bg-brand-panel hover:text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* min-w-0 lets the content shrink instead of overflowing next to the sidebar */}
      <main className="min-w-0 flex-1 p-4 sm:p-6">
        <Outlet context={contexto} />
      </main>
    </div>
  );
}

export default SellerLayout;