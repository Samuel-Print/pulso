import { useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Footer, Navbar } from './shared/components';
import AppRoutes from './shared/routes/AppRoutes';

// Rutas que se ven a pantalla completa, sin header ni footer
const RUTAS_SIN_LAYOUT = ['/login', '/recuperar-contrasena'];

function App() {
  const { pathname } = useLocation();
  const ocultarLayout = RUTAS_SIN_LAYOUT.includes(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-surface-paper">
      {!ocultarLayout && <Navbar />}
      <main className="flex-1">
        <AppRoutes />
      </main>
      {!ocultarLayout && <Footer />}

      {/* Alertas: arriba al centro, con los colores de Pulso */}
      <Toaster
        position="top-center"
        toastOptions={{
          classNames: {
            toast: 'rounded-xl! border! border-line-default! bg-surface-white! text-brand-ink! shadow-lg!',
            title: 'font-semibold!',
            description: 'text-mute!',
          },
        }}
      />
    </div>
  );
}

export default App;