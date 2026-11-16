import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Message } from '../../shared/components';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { CancelLink, ProductForm } from '../components/ProductForm';
import { getOwnProduct } from '../services/catalogService';
import type { Product } from '../types';

type LoadResult = { id: string; product: Product } | { id: string; error: string };

// Edit a product after reviewing the catalog (fix what is missing before publishing).
// Route: /catalogo/:id/editar
export default function EditProductPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    getOwnProduct(id)
      .then((response) => {
        if (!cancelled) setResult({ id, product: response.producto });
      })
      .catch((error) => {
        if (cancelled) return;
        const parsed = parseApiError(error);
        if (parsed.status === 401) {
          clearSession();
          navigate('/login', { replace: true });
          return;
        }
        setResult({ id, error: parsed.mensaje });
      });

    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const current = result?.id === id ? result : null;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-1 py-2 md:px-6 md:py-4">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
            Catálogo con IA · Editar
          </p>
          <h1 className="font-display text-3xl font-bold text-brand-ink md:text-[40px] md:leading-tight">
            Editar producto
          </h1>
          <p className="max-w-xl text-base text-mute">
            Corrige o completa la información antes de publicarlo.
          </p>
        </div>

        <CancelLink to="/catalogo" />
      </header>

      {!current && <p className="text-sm text-mute">Cargando producto…</p>}

      {current && 'error' in current && (
        <Message variant="error" title="No pudimos abrir el producto">
          {current.error}{' '}
          <Link to="/catalogo" className="font-semibold underline">
            Volver al catálogo
          </Link>
        </Message>
      )}

      {current && 'product' in current && <ProductForm key={current.product._id} product={current.product} />}
    </div>
  );
}
