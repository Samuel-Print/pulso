import { Routes, Route } from "react-router-dom";
import RegisterEstablishmentPage from "../../establishments/pages/RegisterEstablishmentPage";
import LandingPage from "../../pages/LandingPage";
import LoginPage  from '../../auth/pages/LoginPage';
import RecoverPasswordPage from '../../auth/pages/RecoverPasswordPage';

// Central place where every route of the app is declared.
// <Routes> renders only the first <Route> whose path matches the current URL.
// App.tsx renders this component inside <main>, between the Navbar and the Footer
export default function AppRoutes() {
  return (
    <Routes>
      {/* Home page */}
      <Route path="/" element={<LandingPage />} />

      {/* Sign in / create account. App.tsx hides the Navbar and Footer on this route (RUTAS_SIN_LAYOUT) */}
      <Route path="/login" element={<LoginPage />} />

      {/* Form to register a new establishment */}
      <Route path="/establecimientos/registrar" element={<RegisterEstablishmentPage />} />

      <Route path="/recuperar-contrasena" element={<RecoverPasswordPage />} />
    </Routes>
  );
}