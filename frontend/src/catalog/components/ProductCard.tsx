import { Link } from 'react-router-dom';
import { cn } from '../../shared/utils/cn';
import type { OwnProduct } from '../types';
import { formatPrice, photoSrc } from '../utils';

// Badge of the card. A draft made by the AI is told apart from a draft written by hand
function getBadge(product: OwnProduct): { label: string; className: string } {
  if (product.estadoPublicacion === 'publicado') {
    return { label: 'Publicado', className: 'bg-status-normal-tint text-status-normal-dark' };
  }
  if (product.estadoPublicacion === 'aprobado') {
    return { label: 'Aprobado', className: 'bg-status-domicilios-tint text-brand-ink' };
  }
  return {
    label: product.origen === 'ia' ? 'Borrador IA' : 'Borrador',
    className: 'bg-status-parcial-tint text-brand-ink',
  };
}

interface ProductCardProps {
  product: OwnProduct;
}

// Card of the mini-store grid: photo (or initial), name, category and price, state and edit button
export function ProductCard({ product }: ProductCardProps) {
  const badge = getBadge(product);
  const subtitle = [product.categoria, formatPrice(product.precio)].filter(Boolean).join(' · ');

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line-default bg-surface-white p-3">
      <div className="flex h-28 items-center justify-center overflow-hidden rounded-xl bg-surface-placeholder">
        {product.fotos[0] ? (
          <img src={photoSrc(product.fotos[0])} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-display text-3xl font-bold text-mute">
            {product.nombre[0]?.toUpperCase()}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-1 px-0.5">
        <p className="truncate font-display text-sm font-bold text-brand-ink">{product.nombre}</p>
        <p className="truncate text-xs text-mute">{subtitle || 'Sin categoría ni precio'}</p>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 px-0.5">
        <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', badge.className)}>
          {badge.label}
        </span>
        <Link
          to={`/catalogo/${product._id}/editar`}
          aria-label={`Editar ${product.nombre}`}
          className="inline-flex h-8 items-center justify-center rounded-full border border-line-border bg-surface-white px-4 text-xs font-semibold text-brand-ink transition-colors hover:bg-surface-chip focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent"
        >
          Editar
        </Link>
      </div>
    </li>
  );
}

// Placeholder drawn while the products are loading (same size as a real card)
export function ProductCardSkeleton() {
  return (
    <li aria-hidden="true" className="flex animate-pulse flex-col gap-3 rounded-2xl border border-line-default bg-surface-white p-3">
      <div className="h-28 rounded-xl bg-surface-placeholder" />
      <div className="h-3.5 w-2/3 rounded bg-surface-chip" />
      <div className="h-3 w-1/2 rounded bg-surface-chip" />
      <div className="mt-1 flex items-center justify-between">
        <div className="h-6 w-20 rounded-full bg-surface-chip" />
        <div className="h-8 w-16 rounded-full bg-surface-chip" />
      </div>
    </li>
  );
}
