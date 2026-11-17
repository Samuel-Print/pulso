import { useState } from 'react';
import type { PublicProduct } from '../../catalog/types';
import { photoSrc } from '../../catalog/utils';
import { cn } from '../../shared/utils/cn';

interface ProductPhotoProps {
  product: PublicProduct;
  // Size and shape come from the parent (aspect-square, aspect-4/3...)
  className?: string;
  // Class of the image, e.g. a zoom on hover
  imgClassName?: string;
}

// Photo of a product. When there is no photo (or it fails to load) the first letter is drawn instead
export function ProductPhoto({ product, className, imgClassName }: ProductPhotoProps) {
  const [failed, setFailed] = useState(false);
  const src = product.fotos[0];

  return (
    <div className={cn('flex items-center justify-center overflow-hidden bg-surface-placeholder', className)}>
      {src && !failed ? (
        <img
          src={photoSrc(src)}
          alt={product.nombre}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn('size-full object-cover', imgClassName)}
        />
      ) : (
        <span aria-hidden="true" className="font-display text-4xl font-bold text-mute">
          {product.nombre[0]?.toUpperCase()}
        </span>
      )}
    </div>
  );
}
