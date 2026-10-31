import { Routes, Route } from "react-router-dom";
import RegisterEstablishmentPage from "../../establishments/pages/RegisterEstablishmentPage";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<h1>Inicio Ejemplo</h1>} />
      <Route path="/establecimientos/registrar" element={<RegisterEstablishmentPage />} />
    </Routes>
  );
}
