import { cn } from '../../shared/utils/cn';

interface ProductPreviewProps {
  name: string;
  category: string;
  price: string;
  photoUrl: string | null;
}

// "$ 2.500" from the digits typed in the price field. Empty price shows nothing
const formatPrice = (digits: string) =>
  digits ? `$ ${Number(digits).toLocaleString('es-CO')}` : '';

// Card that shows the product the way a citizen sees it in the mini-store.
// Empty values fall back to neutral placeholders so the layout never collapses
export function ProductPreview({ name, category, price, photoUrl }: ProductPreviewProps) {
  const title = name.trim();
  const subtitle = [category, formatPrice(price)].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line-default bg-surface-white p-3.5">
      <div className="flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl bg-surface-placeholder">
        {photoUrl ? (
          <img src={photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-display text-4xl font-bold text-mute">
            {title ? title[0].toUpperCase() : 'A'}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-0.5 px-0.5 pb-0.5">
        <p className={cn('truncate font-display text-base font-bold', title ? 'text-brand-ink' : 'text-placeholder')}>
          {title || 'Nombre del producto'}
        </p>
        <p className="truncate text-xs text-mute">{subtitle || 'Categoría · Precio'}</p>
      </div>
    </div>
  );
}
