import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Message } from '../../shared/components';
import { usePanel } from '../../shared/layouts/usePanel';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { EstablishmentForm } from '../components/EstablishmentForm';
import { getOwnBusiness } from '../services/establishmentService';
import type { OwnBusinessDetail } from '../types';

type LoadResult = { id: string; business: OwnBusinessDetail } | { id: string; error: string };

// Edit one of the seller's businesses. It is the registration form (same design and fields),
// opened with the stored data. Route: /mis-negocios/:id/editar
export default function EditEstablishmentPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  // The sidebar lists the seller's businesses, so it is refreshed after saving (the name may have changed)
  const { recargarNegocios } = usePanel();
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    getOwnBusiness(id)
      .then((business) => {
        if (!cancelled) setResult({ id, business });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setResult({ id, error: parsed.status === 404 ? 'No encontramos este negocio en tu cuenta.' : parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  // A result that belongs to another id (the person moved to a different business) counts as still loading
  const current = result?.id === id ? result : null;

  const handleSaved = (name: string) => {
    toast.success('Cambios guardados', { description: name });
    recargarNegocios();
    navigate('/mis-negocios');
  };

  return (
    <div className="bg-surface-paper px-5 py-8 md:px-14 md:py-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <p className="font-mono text-xs uppercase tracking-wider text-mute">Mis negocios · Editar</p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Editar negocio
          </h1>
          <p className="text-base text-mute">Actualiza la información y el estado de tu negocio cuando lo necesites.</p>
        </header>

        {!current && <FormSkeleton />}

        {current && 'error' in current && (
          <Message variant="error" title="No pudimos abrir el negocio">
            {current.error}{' '}
            <Link to="/mis-negocios" className="font-semibold underline">
              Volver a mis negocios
            </Link>
          </Message>
        )}

        {current && 'business' in current && (
          <EstablishmentForm key={current.business._id} business={current.business} onSaved={handleSaved} />
        )}
      </div>
    </div>
  );
}

// Gray placeholders with the shape of the form while the business loads
function FormSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid animate-pulse items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"
    >
      <div className="flex flex-col gap-6">
        <div className="h-96 rounded-2xl border border-line-default bg-surface-white" />
        <div className="h-40 rounded-2xl border border-line-default bg-surface-white" />
      </div>
      <div className="h-64 rounded-2xl border border-line-default bg-surface-white" />
    </div>
  );
}
