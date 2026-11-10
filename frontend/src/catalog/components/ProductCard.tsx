import { Link } from 'react-router-dom';
import { Button } from '../../shared/components';
import { cn } from '../../shared/utils/cn';
import type { OwnProduct, PublicationState } from '../types';
import { describeMissing, formatPrice, photoSrc } from '../utils';

const STATE_BADGE: Record<PublicationState, { label: string; className: string }> = {
  borrador: { label: 'Borrador', className: 'bg-status-parcial-tint text-brand-ink' },
  aprobado: { label: 'Aprobado', className: 'bg-status-domicilios-tint text-brand-ink' },
  publicado: { label: 'Publicado', className: 'bg-status-normal-tint text-status-normal-dark' },
};

interface ProductCardProps {
  product: OwnProduct;
  // True while this product is being published
  publishing: boolean;
  // Disables the publish button while another publish is running
  busy: boolean;
  onPublish: (product: OwnProduct) => void;
}

// Row of the catalog review: photo, data, state, what is missing and the actions
export function ProductCard({ product, publishing, busy, onPublish }: ProductCardProps) {
  const badge = STATE_BADGE[product.estadoPublicacion];
  const isPublished = product.estadoPublicacion === 'publicado';
  const missing = product.faltantesParaPublicar;
  const subtitle = [product.categoria, formatPrice(product.precio)].filter(Boolean).join(' · ');

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-line-default bg-surface-white p-4 sm:flex-row sm:items-center">
      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-placeholder">
        {product.fotos[0] ? (
          <img src={photoSrc(product.fotos[0])} alt="" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-display text-2xl font-bold text-mute">
            {product.nombre[0]?.toUpperCase()}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-display text-base font-bold text-brand-ink">{product.nombre}</p>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', badge.className)}>
            {badge.label}
          </span>
        </div>

        <p className="truncate text-sm text-mute">{subtitle || 'Sin categoría ni precio'}</p>

        {!isPublished && missing.length > 0 && (
          <p className="text-xs font-medium text-brand-borgona">Falta: {describeMissing(missing)}</p>
        )}
        {!isPublished && missing.length === 0 && (
          <p className="text-xs font-medium text-status-normal-dark">Listo para publicar</p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        <Link
          to={`/catalogo/${product._id}/editar`}
          className="inline-flex h-9 items-center justify-center rounded-full border border-line-border bg-surface-white px-4 text-xs font-semibold text-brand-ink transition-colors hover:bg-surface-chip"
        >
          Editar
        </Link>

        {!isPublished && (
          <Button
            variant="accent"
            className="h-9 px-4 text-xs"
            loading={publishing}
            disabled={busy || missing.length > 0}
            onClick={() => onPublish(product)}
          >
            Publicar
          </Button>
        )}
      </div>
    </li>
  );
}
