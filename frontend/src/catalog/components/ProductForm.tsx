import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button, Input, Select, Textarea } from '../../shared/components';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { PHOTO_ACCEPT, PHOTO_MAX_MB, PRODUCT_CATEGORIES } from '../constants';
import { ProductPreview } from './ProductPreview';

// Small upload arrow used in the "Subir foto" button
function UploadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
      <path
        d="M8 10.5V2.5M5 5.5l3-3 3 3M2.5 10v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Manual product form + live preview of the citizen card.
// DESIGN ONLY: the values live in local state so the preview reacts while typing,
// but nothing is sent anywhere yet.
// TODO: connect "Guardar producto" and "Guardar y agregar otro" to the catalog service
export function ProductForm() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(PRODUCT_CATEGORIES[0].value);
  // Only digits, so "2.500" and "2500" end up as the same value
  const [price, setPrice] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // Frees the temporary photo URL when it changes or the page closes
  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoUrl(URL.createObjectURL(file));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // TODO: validate and save the product
  };

  const categoryLabel = PRODUCT_CATEGORIES.find((option) => option.value === category)?.label ?? '';

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      {/* Form card */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-2xl border border-line-default bg-surface-white p-5 md:p-7"
      >
        <h2 className="font-display text-xl font-bold text-brand-ink">Datos del producto</h2>

        <Input
          label="Nombre"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Ej. Almojábana"
        />

        <Textarea
          label="Descripción"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Cuéntale al ciudadano qué es y qué lo hace especial"
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Categoría"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            options={PRODUCT_CATEGORIES}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="product-price" className="text-sm font-semibold text-body">
              Precio <span className="font-normal text-mute">(opcional)</span>
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base text-mute"
              >
                $
              </span>
              <input
                id="product-price"
                inputMode="numeric"
                value={price ? Number(price).toLocaleString('es-CO') : ''}
                onChange={(event) => setPrice(event.target.value.replace(/\D/g, '').slice(0, 9))}
                placeholder="0"
                className="h-12 w-full rounded-xl border border-line-border bg-surface-white pl-8 pr-4 text-base text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink"
              />
            </div>
          </div>
        </div>

        {/* Photo */}
        <div className="flex items-center gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-placeholder">
            {photoUrl ? (
              <img src={photoUrl} alt="Foto del producto" className="size-full object-cover" />
            ) : (
              <span aria-hidden="true" className="font-display text-2xl font-bold text-mute">
                {name.trim() ? name.trim()[0].toUpperCase() : 'A'}
              </span>
            )}
          </div>

          <div className="flex flex-col items-start gap-1.5">
            <p className="text-sm font-semibold text-body">Foto del producto</p>
            <input
              ref={fileInput}
              type="file"
              accept={PHOTO_ACCEPT}
              onChange={handlePhoto}
              className="sr-only"
              tabIndex={-1}
              aria-label="Elegir foto del producto"
            />
            <Button variant="secondary" className="h-9 px-4 text-xs" onClick={() => fileInput.current?.click()}>
              <UploadIcon className="size-3.5" />
              {photoUrl ? 'Cambiar foto' : 'Subir foto'}
            </Button>
            <p className="text-xs text-mute">JPG, PNG o WEBP · máx. {PHOTO_MAX_MB} MB</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-1">
          <Button type="submit" variant="accent">
            Guardar producto
          </Button>
          <Button type="submit" variant="secondary">
            Guardar y agregar otro
          </Button>
        </div>
      </form>

      {/* Preview column */}
      <aside aria-label="Vista previa" className="flex flex-col gap-4">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
          Así lo ve el ciudadano
        </h2>
        <ProductPreview name={name} category={categoryLabel} price={price} photoUrl={photoUrl} />

        <div className="flex flex-col gap-1.5 rounded-2xl border border-line-default bg-surface-white p-4">
          <p className="text-sm font-semibold text-brand-ink">Sin IA también funciona</p>
          <p className="text-xs leading-relaxed text-mute">
            El registro manual siempre está disponible, aunque el servicio de IA falle.
          </p>
        </div>
      </aside>
    </div>
  );
}

// Cancel button reused by the page header (link that looks like a button)
export function CancelLink({ to }: { to: string }) {
  return (
    <Link to={to} className={buttonClasses({ variant: 'secondary' })}>
      Cancelar
    </Link>
  );
}
