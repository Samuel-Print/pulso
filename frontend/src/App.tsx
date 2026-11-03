import { Toaster } from 'sonner';
import AppRoutes from './shared/routes/AppRoutes';

// The Navbar/Footer (public pages) and the SellerSidebar (seller area) are now drawn
// by the layouts defined in AppRoutes, so App only renders the routes and the alerts
function App() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-paper">
      <AppRoutes />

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