import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPublishedProducts } from '../../catalog/services/catalogService';
import type { PublicProduct } from '../../catalog/types';
import { formatPrice } from '../../catalog/utils';
import { ArrowRightIcon } from '../../shared/components/icons';
import { ProductPhoto } from './ProductPhoto';

// How many products are shown in the panel before the "ver mini-tienda completa" button
const PREVIEW_COUNT = 3;

interface MiniStoreProps {
  establishmentId: string;
}

// Small card of the panel: photo, title, description and price
function PreviewCard({ product }: { product: PublicProduct }) {
  return (
    <li className="flex min-w-0 flex-col gap-1.5">
      <ProductPhoto product={product} className="aspect-square w-full rounded-xl" />
      <p className="line-clamp-2 font-display text-[13px] font-bold leading-tight text-brand-ink">{product.nombre}</p>
      {product.descripcion && (
        <p className="line-clamp-2 text-[11px] leading-snug text-body-2">{product.descripcion}</p>
      )}
      {typeof product.precio === 'number' && (
        <p className="mt-auto font-mono text-xs text-mute">{formatPrice(product.precio)}</p>
      )}
    </li>
  );
}

function MiniStoreSkeleton() {
  return (
    <ul aria-hidden="true" className="grid animate-pulse grid-cols-3 gap-2">
      {Array.from({ length: PREVIEW_COUNT }, (_, index) => (
        <li key={index} className="flex flex-col gap-1.5">
          <div className="aspect-square rounded-xl bg-surface-placeholder" />
          <div className="h-3 w-4/5 rounded bg-surface-chip" />
          <div className="h-3 w-3/5 rounded bg-surface-chip" />
        </li>
      ))}
    </ul>
  );
}

// "Mini-tienda" of the selected business: 3 products in the panel and a link to the full screen
// (/descubrir/:id/mini-tienda). The section is hidden when the business has no published products
export function MiniStore({ establishmentId }: MiniStoreProps) {
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(true);

  // The parent uses key={establishment.id}, so this runs once per selected business
  useEffect(() => {
    let cancelled = false;

    getPublishedProducts(establishmentId)
      .then((response) => {
        if (!cancelled) setProducts(response.productos);
      })
      .catch(() => {
        // Without products the section is simply not shown: the contact data above is still useful
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [establishmentId]);

  if (!loading && products.length === 0) return null;

  return (
    <section aria-labelledby="mini-store-title" className="flex flex-col gap-3">
      <h3 id="mini-store-title" className="font-mono text-[10px] uppercase tracking-wider text-mute">
        Mini-tienda
      </h3>

      {loading ? (
        <MiniStoreSkeleton />
      ) : (
        <>
          <ul className="grid grid-cols-3 gap-2">
            {products.slice(0, PREVIEW_COUNT).map((product) => (
              <PreviewCard key={product._id} product={product} />
            ))}
          </ul>

          <Link
            to={`/descubrir/${establishmentId}/mini-tienda`}
            className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line-border bg-surface-white px-4 text-sm font-semibold text-brand-ink transition-colors hover:border-brand-ink hover:bg-brand-ink hover:text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink"
          >
            Ver mini-tienda completa ({products.length})
            <ArrowRightIcon className="size-4 transition-colors group-hover:text-brand-accent" />
          </Link>
        </>
      )}
    </section>
  );
}
