import { Routes, Route } from "react-router-dom";
import RegisterEstablishmentPage from "../../establishments/pages/RegisterEstablishmentPage";
import LandingPage from "../../pages/LandingPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/establecimientos/registrar" element={<RegisterEstablishmentPage />} />
    </Routes>
  );
}
