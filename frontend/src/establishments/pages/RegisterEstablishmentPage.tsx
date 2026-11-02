import { Link } from 'react-router-dom';
import { Message } from '../../shared/components';
import { getToken } from '../../shared/utils/authStorage';
import { EstablishmentForm } from '../components/EstablishmentForm';

// Registration page for Admin and Seller accounts. The form is only offered while a session token
// exists; the API still checks the token and the role on every request.
// The surrounding Navbar and Footer come from the app layout.
export default function RegisterEstablishmentPage() {
  const hasSession = getToken() !== null;

  return (
    <div className="bg-surface-paper px-5 py-8 md:px-14 md:py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-xs uppercase tracking-wider text-mute">Mis negocios · Nuevo</p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Registrar negocio
          </h1>
          <p className="text-base text-mute">
            Cuéntale a Pereira quién eres, dónde estás y cómo pueden pedirte.
          </p>
        </header>

        {hasSession ? (
          <EstablishmentForm />
        ) : (
          <Message variant="warning" title="Necesitas iniciar sesión">
            Para registrar un negocio ingresa con tu cuenta.{' '}
            <Link to="/login" className="font-semibold underline">
              Ir a iniciar sesión
            </Link>
          </Message>
        )}
      </div>
    </div>
  );
}
