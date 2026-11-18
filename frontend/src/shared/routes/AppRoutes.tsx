import { Routes, Route, Navigate } from "react-router-dom";
import { Routes, Route, Navigate } from "react-router-dom";
import RegisterEstablishmentPage from "../../establishments/pages/RegisterEstablishmentPage";
import EditEstablishmentPage from "../../establishments/pages/EditEstablishmentPage";
import LandingPage from "../../pages/LandingPage";
import MyAccountPage from "../../account/pages/MyAccountPage";
import LoginPage  from '../../auth/pages/LoginPage';
import RecoverPasswordPage from '../../auth/pages/RecoverPasswordPage';
import { PublicLayout } from '../layouts/PublicLayout';
import { SellerLayout } from '../layouts/SellerLayout';
import { RequireAdmin } from '../layouts/RequireAdmin';
import AccountsPage from "../../users/pages/AccountsPage";
import { AdminLayout } from '../layouts/AdminLayout';
import StatisticsPage from '../../statistics/pages/StatisticsPage';
import DiscoverPage from '../../map/pages/DiscoverPage';
import MiniStorePage from '../../map/pages/MiniStorePage';
import ManualProductPage from "../../catalog/pages/ManualProductPage";
import EditProductPage from "../../catalog/pages/EditProductPage";
import CatalogPage from "../../catalog/pages/CatalogPage";
import ReviewDraftPage from "../../catalog/pages/ReviewDraftPage";
import SalesChannelsPage from "../../establishments/pages/SalesChannelsPage";
import MyBusinessesPage from "../../establishments/pages/MyBusinessesPage";
import ExploreBusinessesPage from "../../establishments/pages/ExploreBusinessesPage";
import ExploreBusinessDetailPage from "../../establishments/pages/ExploreBusinessDetailPage";
import BusinessDetailPage from "../../establishments/pages/BusinessDetailPage";
import LegalPage from '../../legal/pages/LegalPage';
import HelpPage from "../../help/pages/HelpPage";
import PulsePage from '../../pulse/pages/PulsePage';

// Temporary screen for seller pages that are not built yet.
// TODO: replace each <Pendiente /> with the real page component
function Pendiente({ nombre }: { nombre: string }) {
  return <h1 className="font-display text-2xl font-bold text-brand-ink">{nombre}</h1>;
}

// Central place where every route of the app is declared.
// <Routes> renders only the first <Route> whose path matches the current URL.
// The layouts decide what surrounds each page: PublicLayout (Navbar + Footer),
// SellerLayout (SellerSidebar) or nothing (full screen pages)
export default function AppRoutes() {
  return (
    <Routes>
      {/* Full screen pages: no Navbar, no Footer, no sidebar */}
      {/* Sign in / create account */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/recuperar-contrasena" element={<RecoverPasswordPage />} />
      <Route path="/descubrir" element={<DiscoverPage />} />
      {/* Full screen mini-store of a business (opened from the detail panel of the map) */}
      <Route path="/descubrir/:id/mini-tienda" element={<MiniStorePage />} />

      {/* Public area: Navbar + Footer */}
      <Route element={<PublicLayout />}>
        {/* Home page */}
        <Route path="/" element={<LandingPage />} />

        {/* Legal documents */}
        <Route path="/terminos" element={<LegalPage section="terminos" />} />
        <Route path="/privacidad" element={<LegalPage section="privacidad" />} />

      </Route>

      {/* Seller area: SellerSidebar. Only reachable with a seller session */}
      <Route element={<SellerLayout />}>
        {/* Form to register a new establishment */}
        <Route path="/establecimientos/registrar" element={<RegisterEstablishmentPage />} />

        {/* Sidebar sections (same paths as NAV_ITEMS in Sellersidebar.tsx) */}
        <Route path="/mi-pulso" element={<PulsePage />} />
        <Route path="/mis-negocios" element={<MyBusinessesPage />} />
        <Route path="/mis-negocios/:id" element={<BusinessDetailPage />} />
        {/* Edit a business: same form as the registration, filled with the stored data */}
        <Route path="/mis-negocios/:id/editar" element={<EditEstablishmentPage />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/catalogo/manual" element={<ManualProductPage />} />
        <Route path="/catalogo/borrador" element={<ReviewDraftPage />} />
        <Route path="/catalogo/:id/editar" element={<EditProductPage />} />
        <Route path="/canales-de-venta" element={<SalesChannelsPage />} />
        <Route path="/explorar" element={<ExploreBusinessesPage />} />
        <Route path="/explorar/:id" element={<ExploreBusinessDetailPage />} />
        <Route path="/mi-cuenta" element={<MyAccountPage />} />
        <Route path="/ayuda" element={<HelpPage />} />

        {/* Administrator area: same layout, but only reachable with the administrator role */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin/cuentas" element={<AccountsPage />} />
          {/* TODO: replace each <Pendiente /> with the real page component */}
          <Route path="/admin/estadisticas" element={<Pendiente nombre="Estadísticas" />} />
          {/* "Negocios" del administrador usa la misma vista que "Explorar negocios" del comerciante */}
          <Route path="/admin/negocios" element={<Navigate to="/explorar" replace />} />
        </Route>
      </Route>

      {/* Administrator area: AdminSidebar. Only reachable with an administrator session */}
      <Route path="/admin" element={<AdminLayout />}>
        {/* Entering /admin lands on the statistics */}
        <Route index element={<Navigate to="estadisticas" replace />} />
        <Route path="estadisticas" element={<StatisticsPage />} />

        {/* Sidebar sections (same paths as NAV_ITEMS in AdminSidebar.tsx) */}
        <Route path="cuentas" element={<Pendiente nombre="Cuentas" />} />
        <Route path="negocios" element={<Pendiente nombre="Negocios" />} />
        <Route path="mis-negocios" element={<Pendiente nombre="Mis negocios" />} />
        <Route path="catalogo" element={<Pendiente nombre="Catálogo con IA" />} />
        <Route path="canales-de-venta" element={<Pendiente nombre="Canales de venta" />} />
        <Route path="mi-cuenta" element={<MyAccountPage />} />
        <Route path="ayuda" element={<Pendiente nombre="Ayuda" />} />
      </Route>
    </Routes>
  );
}