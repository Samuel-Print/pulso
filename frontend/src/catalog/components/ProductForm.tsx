import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button, Input, Message, Select, Textarea } from '../../shared/components';
import { buttonClasses } from '../../shared/utils/buttonClasses';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  NAME_MIN,
  PHOTO_ACCEPT,
  PHOTO_MAX_COUNT,
  PHOTO_MAX_MB,
  PRICE_MAX_DIGITS,
} from '../constants';
import { useOwnEstablishments } from '../hooks/useOwnEstablishments';
import { useProductCategories } from '../hooks/useProductCategories';
import { createProduct, updateProduct } from '../services/catalogService';
import type { Product, SaveProductResponse, UpdateProductInput } from '../types';
import { describeMissing, photoSrc, priceToDigits } from '../utils';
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

// Error text under a field that is not one of the shared inputs
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-brand-borgona">
      {message}
    </p>
  );
}

const ACCEPTED_TYPES = PHOTO_ACCEPT.split(',');
const MAX_PHOTO_BYTES = PHOTO_MAX_MB * 1024 * 1024;

type FormErrors = Record<string, string>;

// Copy of the errors without one field
function withoutError(errors: FormErrors, field: string): FormErrors {
  const rest = { ...errors };
  delete rest[field];
  return rest;
}

interface ProductFormProps {
  // When it comes, the form edits that product (PATCH). Without it, it creates a new one (POST)
  product?: Product;
}

// Product form + live preview of the citizen card, connected to the catalog API.
// Create: saves the product as a DRAFT (it only reaches the mini-store when it is published
// from the catalog page). Edit: sends only the fields that changed.
export function ProductForm({ product }: ProductFormProps) {
  const navigate = useNavigate();
  const isEdit = product !== undefined;

  const { establishments, loading: loadingEstablishments, error: establishmentsError, retry } =
    useOwnEstablishments(!isEdit);

  const initialPrice = priceToDigits(product?.precio);
  const [name, setName] = useState(product?.nombre ?? '');
  const [description, setDescription] = useState(product?.descripcion ?? '');
  // Categories come from the database. Until the user picks one, a new product uses the first
  // category of the list and an existing one keeps its own (or none)
  const {
    categories,
    loading: loadingCategories,
    error: categoriesError,
    retry: retryCategories,
  } = useProductCategories();
  const [chosenCategory, setChosenCategory] = useState<string | null>(null);
  const category = chosenCategory ?? (product ? (product.categoria ?? '') : (categories[0] ?? ''));
  // Only digits, so "2.500" and "2500" end up as the same value
  const [price, setPrice] = useState(initialPrice);
  const [chosenEstablishmentId, setChosenEstablishmentId] = useState('');
  // Photos already saved in the server (edit) minus the ones the user removed, plus the new files
  const [removedPhotos, setRemovedPhotos] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLDivElement>(null);

  // Temporary URLs to preview the new files. They are freed when the files change or the page closes
  const newPreviews = useMemo(() => newFiles.map((file) => URL.createObjectURL(file)), [newFiles]);
  useEffect(() => {
    return () => newPreviews.forEach((url) => URL.revokeObjectURL(url));
  }, [newPreviews]);

  const keptPhotos = (product?.fotos ?? []).filter((path) => !removedPhotos.includes(path));
  const photoCount = keptPhotos.length + newFiles.length;
  const previewPhoto = keptPhotos[0] ? photoSrc(keptPhotos[0]) : (newPreviews[0] ?? null);

  // The seller picks the establishment only when there is more than one
  const establishmentId = chosenEstablishmentId || establishments[0]?._id || '';
  const missingEstablishment = !isEdit && !loadingEstablishments && !establishmentsError && establishments.length === 0;
  const blocked = saving || (!isEdit && (loadingEstablishments || !establishmentId));

  const clearError = (field: string) =>
    setErrors((current) => (current[field] ? withoutError(current, field) : current));

  const handlePhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    // Lets the user choose the same file again later
    event.target.value = '';
    if (picked.length === 0) return;

    let problem = '';
    const valid = picked.filter((file) => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        problem = 'Solo se permiten fotos JPG, PNG o WEBP.';
        return false;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        problem = `Cada foto debe pesar máximo ${PHOTO_MAX_MB} MB.`;
        return false;
      }
      return true;
    });

    const room = PHOTO_MAX_COUNT - photoCount;
    if (valid.length > room) problem = `Un producto puede tener máximo ${PHOTO_MAX_COUNT} fotos.`;

    setNewFiles((current) => [...current, ...valid.slice(0, Math.max(room, 0))]);
    setErrors((current) => {
      const rest = withoutError(current, 'fotos');
      return problem ? { ...rest, fotos: problem } : rest;
    });
  };

  // Same rules as the backend (catalog.validator.js), so the user finds out before the request
  const validate = (): FormErrors => {
    const found: FormErrors = {};
    const cleanName = name.trim();

    if (!isEdit && !establishmentId) found.establecimientoId = 'Selecciona el establecimiento del producto.';
    if (!cleanName) found.nombre = 'El nombre del producto es obligatorio.';
    else if (cleanName.length < NAME_MIN) found.nombre = `El nombre debe tener al menos ${NAME_MIN} caracteres.`;
    else if (cleanName.length > NAME_MAX) found.nombre = `El nombre no puede superar ${NAME_MAX} caracteres.`;
    if (description.trim().length > DESCRIPTION_MAX) {
      found.descripcion = `La descripción no puede superar ${DESCRIPTION_MAX} caracteres.`;
    }
    if (price && Number(price) <= 0) found.precio = 'El precio debe ser mayor que cero.';

    return found;
  };

  // Turns the backend answer { errores: [{ campo, mensaje }] } into messages under each field
  const showServerError = (error: unknown) => {
    const parsed = parseApiError(error);

    // The token expired or is not valid anymore
    if (parsed.status === 401) {
      clearSession();
      toast.error('Tu sesión expiró. Inicia sesión de nuevo.');
      navigate('/login', { replace: true });
      return;
    }

    const byField: FormErrors = {};
    for (const item of parsed.errores) {
      if (!byField[item.campo]) byField[item.campo] = item.mensaje;
    }
    setErrors(byField);
    toast.error(parsed.mensaje);
  };

  const notifySaved = (response: SaveProductResponse) => {
    const missing = response.faltantesParaPublicar;
    toast.success(response.mensaje, {
      description: missing.length > 0 ? `Para publicarlo aún falta: ${describeMissing(missing)}.` : undefined,
    });
  };

  const resetForNext = () => {
    setName('');
    setDescription('');
    setPrice('');
    setNewFiles([]);
    setErrors({});
    // The category and the establishment stay: the next product is usually from the same place
    nameInput.current?.querySelector('input')?.focus();
  };

  const save = async (mode: 'finish' | 'another') => {
    if (blocked) return;

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast.error('Revisa los campos marcados.');
      return;
    }

    setSaving(true);
    try {
      if (product) {
        // Only what changed travels to the server
        const cambios: UpdateProductInput['cambios'] = {};
        if (name.trim() !== product.nombre) cambios.nombre = name.trim();
        if (description.trim() !== (product.descripcion ?? '')) cambios.descripcion = description.trim();
        if (category && category !== (product.categoria ?? '')) cambios.categoria = category;
        if (price && price !== initialPrice) cambios.precio = price;

        if (Object.keys(cambios).length === 0 && newFiles.length === 0 && removedPhotos.length === 0) {
          toast.info('No hay cambios por guardar.');
          return;
        }

        const response = await updateProduct(product._id, {
          cambios,
          nuevasFotos: newFiles,
          fotosEliminar: removedPhotos,
        });
        notifySaved(response);
        navigate('/catalogo');
        return;
      }

      const response = await createProduct({
        establecimientoId: establishmentId,
        nombre: name.trim(),
        descripcion: description.trim(),
        categoria: category,
        precio: price,
        fotos: newFiles,
      });
      notifySaved(response);

      if (mode === 'another') resetForNext();
      else navigate('/catalogo');
    } catch (error) {
      showServerError(error);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void save('finish');
  };

  const categoryOptions = categories.map((item) => ({ value: item, label: item }));
  // A product saved with a text that is not in the list (old data, AI flow) keeps it as an option
  if (category && !categories.includes(category)) categoryOptions.push({ value: category, label: category });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      {/* Form card */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-5 rounded-2xl border border-line-default bg-surface-white p-5 md:p-7"
      >
        <h2 className="font-display text-xl font-bold text-brand-ink">
          {isEdit ? 'Editar producto' : 'Datos del producto'}
        </h2>

        {/* Establishment: only when creating */}
        {establishmentsError && (
          <Message variant="error" title="No pudimos cargar tus negocios">
            {establishmentsError}{' '}
            <button type="button" onClick={retry} className="font-semibold underline">
              Reintentar
            </button>
          </Message>
        )}
        {missingEstablishment && (
          <Message variant="warning" title="Primero registra un negocio">
            Los productos se guardan dentro de un negocio.{' '}
            <Link to="/establecimientos/registrar" className="font-semibold underline">
              Registrar negocio
            </Link>
          </Message>
        )}
        {!isEdit && establishments.length > 1 && (
          <Select
            label="Negocio"
            value={establishmentId}
            onChange={(event) => {
              setChosenEstablishmentId(event.target.value);
              clearError('establecimientoId');
            }}
            options={establishments.map((item) => ({ value: item._id, label: item.nombre }))}
            error={errors.establecimientoId}
          />
        )}

        <div ref={nameInput}>
          <Input
            label="Nombre"
            value={name}
            maxLength={NAME_MAX}
            onChange={(event) => {
              setName(event.target.value);
              clearError('nombre');
            }}
            placeholder="Ej. Almojábana"
            error={errors.nombre}
          />
        </div>

        <Textarea
          label="Descripción"
          rows={3}
          value={description}
          maxLength={DESCRIPTION_MAX}
          onChange={(event) => {
            setDescription(event.target.value);
            clearError('descripcion');
          }}
          placeholder="Cuéntale al ciudadano qué es y qué lo hace especial"
          hint="Es necesaria para poder publicar el producto."
          error={errors.descripcion}
        />

        {categoriesError && (
          <Message variant="warning" title="No pudimos cargar las categorías">
            {categoriesError} Puedes guardar el borrador y elegirla después.{' '}
            <button type="button" onClick={retryCategories} className="font-semibold underline">
              Reintentar
            </button>
          </Message>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Select
            label="Categoría"
            value={category}
            onChange={(event) => {
              setChosenCategory(event.target.value);
              clearError('categoria');
            }}
            options={categoryOptions}
            placeholder={category ? undefined : loadingCategories ? 'Cargando categorías...' : 'Selecciona una categoría'}
            disabled={loadingCategories}
            error={errors.categoria}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="product-price" className="text-sm font-semibold text-body">
              Precio <span className="font-normal text-mute">(necesario para publicar)</span>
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
                onChange={(event) => {
                  setPrice(event.target.value.replace(/\D/g, '').slice(0, PRICE_MAX_DIGITS));
                  clearError('precio');
                }}
                placeholder="0"
                aria-invalid={errors.precio ? true : undefined}
                className={cn(
                  'h-12 w-full rounded-xl border bg-surface-white pl-8 pr-4 text-base text-brand-ink outline-none transition-colors placeholder:text-placeholder',
                  errors.precio ? 'border-brand-borgona' : 'border-line-border focus:border-brand-ink'
                )}
              />
            </div>
            <FieldError message={errors.precio} />
          </div>
        </div>

        {/* Photos: up to PHOTO_MAX_COUNT */}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-body">
            Fotos del producto <span className="font-normal text-mute">(al menos una para publicar)</span>
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {keptPhotos.map((path) => (
              <PhotoTile
                key={path}
                src={photoSrc(path)}
                onRemove={() => {
                  setRemovedPhotos((current) => [...current, path]);
                  clearError('fotos');
                }}
              />
            ))}
            {newFiles.map((file, index) => (
              <PhotoTile
                key={`${file.name}-${file.lastModified}-${index}`}
                src={newPreviews[index]}
                onRemove={() => {
                  setNewFiles((current) => current.filter((_, i) => i !== index));
                  clearError('fotos');
                }}
              />
            ))}

            {photoCount === 0 && (
              <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-surface-placeholder">
                <span aria-hidden="true" className="font-display text-2xl font-bold text-mute">
                  {name.trim() ? name.trim()[0].toUpperCase() : 'A'}
                </span>
              </div>
            )}

            <div className="flex flex-col items-start gap-1.5">
              <input
                ref={fileInput}
                type="file"
                accept={PHOTO_ACCEPT}
                multiple
                onChange={handlePhotos}
                className="sr-only"
                tabIndex={-1}
                aria-label="Elegir fotos del producto"
              />
              <Button
                variant="secondary"
                className="h-9 px-4 text-xs"
                disabled={photoCount >= PHOTO_MAX_COUNT}
                onClick={() => fileInput.current?.click()}
              >
                <UploadIcon className="size-3.5" />
                {photoCount > 0 ? 'Agregar foto' : 'Subir foto'}
              </Button>
              <p className="text-xs text-mute">
                JPG, PNG o WEBP · máx. {PHOTO_MAX_MB} MB · hasta {PHOTO_MAX_COUNT} fotos
              </p>
            </div>
          </div>
          <FieldError message={errors.fotos} />
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-1">
          {isEdit ? (
            <Button type="submit" variant="accent" loading={saving} disabled={blocked}>
              Guardar cambios
            </Button>
          ) : (
            <>
              <Button type="submit" variant="accent" loading={saving} disabled={blocked}>
                Guardar producto
              </Button>
              <Button variant="secondary" disabled={blocked} onClick={() => void save('another')}>
                Guardar y agregar otro
              </Button>
            </>
          )}
        </div>
      </form>

      {/* Preview column */}
      <aside aria-label="Vista previa" className="flex flex-col gap-4">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.15em] text-mute">
          Así lo ve el ciudadano
        </h2>
        <ProductPreview name={name} category={category} price={price} photoUrl={previewPhoto} />

        <div className="flex flex-col gap-1.5 rounded-2xl border border-line-default bg-surface-white p-4">
          <p className="text-sm font-semibold text-brand-ink">
            {isEdit ? 'Los cambios se ven al guardar' : 'Se guarda como borrador'}
          </p>
          <p className="text-xs leading-relaxed text-mute">
            {isEdit
              ? 'Si el producto ya está publicado, debe seguir completo: nombre, descripción, categoría, precio y una foto.'
              : 'Revísalo en tu catálogo y publícalo cuando esté completo. Sin IA también funciona: el registro manual siempre está disponible.'}
          </p>
        </div>
      </aside>
    </div>
  );
}

// Thumbnail of a photo with a button to remove it
function PhotoTile({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <div className="relative size-20 shrink-0">
      <img src={src} alt="Foto del producto" className="size-full rounded-xl object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Quitar foto"
        className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-brand-ink text-[10px] leading-none text-on-dark hover:bg-brand-borgona"
      >
        ✕
      </button>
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
