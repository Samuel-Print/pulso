import { Footer, Navbar } from './shared/components';
import AppRoutes from './shared/routes/AppRoutes';

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-paper">
      <Navbar />
      <main className="flex-1">
        <AppRoutes />
      </main>
      <Footer />
    </div>
  );
}

export default App;
