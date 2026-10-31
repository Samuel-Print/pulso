import { Link } from 'react-router-dom';
import { Footer, Message, Navbar } from '../../shared/components';
import { getToken } from '../../shared/utils/authStorage';
import { EstablishmentForm } from '../components/EstablishmentForm';

// Registration page for Admin and Seller accounts. The form is only offered while a session token
// exists; the API still checks the token and the role on every request.
export default function RegisterEstablishmentPage() {
  const hasSession = getToken() !== null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1 bg-surface-paper px-6 py-10 md:px-14">
        <div className="mx-auto flex max-w-3xl flex-col gap-8">
          <header className="flex flex-col gap-2">
            <h1 className="font-display text-3xl font-bold text-brand-ink md:text-4xl">
              Registrar establecimiento
            </h1>
            <p className="text-base text-mute">
              Cuéntale a la ciudadanía cómo está funcionando tu negocio y por dónde pueden comprarte.
            </p>
          </header>

          {hasSession ? (
            <div className="rounded-2xl border border-line-default bg-surface-white p-6 md:p-8">
              <EstablishmentForm />
            </div>
          ) : (
            <Message variant="warning" title="Necesitas iniciar sesión">
              Para registrar un establecimiento ingresa con tu cuenta.{' '}
              <Link to="/login" className="font-semibold underline">
                Ir a iniciar sesión
              </Link>
            </Message>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
