import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDownIcon, PencilIcon, SparkleIcon } from '../../shared/components/icons';
import { cn } from '../../shared/utils/cn';
import { parseApiError } from '../../shared/utils/apiError';
import { DESCRIPTION_MAX, NAME_MAX } from '../constants';
import { updateProduct } from '../services/catalogService';
import type { MissingField, OwnProduct, Product } from '../types';
import { describeMissing, photoSrc } from '../utils';

// Time without typing before the change is saved on its own
const AUTOSAVE_DELAY_MS = 800;

// "pending" = typed but not sent yet, "saving" = request in flight
export type CardSaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

type Fields = { nombre: string; descripcion: string; categoria: string };

interface DraftProductCardProps {
  product: OwnProduct;
  index: number;
  categories: string[];
  // Called with the product saved by the backend, so the page can refresh what is missing
  onSaved: (product: Product, missing: MissingField[]) => void;
  onStatusChange: (id: string, status: CardSaveStatus) => void;
}

const fieldLabel = 'text-xs font-semibold text-brand-ink';
const fieldBase =
  'w-full rounded-xl border bg-surface-white px-3 text-sm text-brand-ink outline-none transition-colors placeholder:text-placeholder focus:border-brand-ink';

// One editable card of the draft: photo (or initial), name, category and description.
// Every change is saved by itself after a short pause (PATCH /catalog/productos/:id).
export function DraftProductCard({ product, index, categories, onSaved, onStatusChange }: DraftProductCardProps) {
  const uid = useId();
  const [fields, setFields] = useState<Fields>({
    nombre: product.nombre,
    descripcion: product.descripcion ?? '',
    categoria: product.categoria ?? '',
  });
  // Last values the backend has, to send only what changed
  const savedRef = useRef<Fields>({ ...fields });
  const latestRef = useRef<Fields>(fields);
  const timerRef = useRef<number | null>(null);
  const onSavedRef = useRef(onSaved);
  const onStatusRef = useRef(onStatusChange);
  const [corrected, setCorrected] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<CardSaveStatus>('idle');

  useEffect(() => {
    onSavedRef.current = onSaved;
    onStatusRef.current = onStatusChange;
  });

  const changeStatus = useCallback(
    (next: CardSaveStatus) => {
      setStatus(next);
      onStatusRef.current(product._id, next);
    },
    [product._id]
  );

  const save = useCallback(async () => {
    timerRef.current = null;
    const current = latestRef.current;
    const cambios: Partial<Fields> = {};
    (Object.keys(current) as (keyof Fields)[]).forEach((key) => {
      if (current[key].trim() !== savedRef.current[key].trim()) cambios[key] = current[key].trim();
    });
    if (Object.keys(cambios).length === 0) {
      changeStatus('idle');
      return;
    }

    changeStatus('saving');
    try {
      const response = await updateProduct(product._id, { cambios, nuevasFotos: [], fotosEliminar: [] });
      savedRef.current = { ...savedRef.current, ...cambios };
      setErrors({});
      setCorrected(true);
      onSavedRef.current(response.producto, response.faltantesParaPublicar);
      // If the user kept typing while the request was in flight, the timer is already running
      changeStatus(timerRef.current ? 'pending' : 'saved');
    } catch (error) {
      const parsed = parseApiError(error);
      const next: Record<string, string> = {};
      parsed.errores?.forEach((item) => {
        next[item.campo] = item.mensaje;
      });
      if (Object.keys(next).length === 0) next.general = parsed.mensaje;
      setErrors(next);
      changeStatus('error');
    }
  }, [product._id, changeStatus]);

  const schedule = (next: Fields) => {
    latestRef.current = next;
    setFields(next);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
    changeStatus('pending');
  };

  // Leaving the page with a change still waiting: save it right away
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        void save();
      }
    };
  }, [save]);

  const flush = () => {
    if (!timerRef.current) return;
    window.clearTimeout(timerRef.current);
    void save();
  };

  const update = (key: keyof Fields) => (value: string) => schedule({ ...latestRef.current, [key]: value });

  // The category of the product may not be in the list (e.g. it was deactivated)
  const options = fields.categoria && !categories.includes(fields.categoria)
    ? [fields.categoria, ...categories]
    : categories;

  const badge =
    product.origen === 'manual'
      ? { label: 'Registro manual', icon: null, className: 'bg-surface-chip text-body' }
      : corrected
        ? { label: 'Corregido por ti', icon: PencilIcon, className: 'bg-surface-accent-soft text-brand-borgona' }
        : { label: 'Sugerido por IA', icon: SparkleIcon, className: 'bg-surface-accent-soft text-brand-borgona' };
  const BadgeIcon = badge.icon;

  const missing = product.faltantesParaPublicar;
  const statusText: Record<CardSaveStatus, string> = {
    idle: '',
    pending: 'Cambios sin guardar…',
    saving: 'Guardando…',
    saved: 'Guardado',
    error: 'No se pudo guardar',
  };

  return (
    <li
      className={cn(
        'flex gap-5 rounded-2xl border bg-surface-white p-4 md:p-5',
        corrected ? 'border-brand-accent ring-1 ring-brand-accent' : 'border-line-default'
      )}
    >
      <div className="hidden size-22 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-placeholder sm:flex">
        {product.fotos[0] ? (
          <img src={photoSrc(product.fotos[0])} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="font-display text-4xl font-bold text-mute">
            {fields.nombre[0]?.toUpperCase()}
          </span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-mute">Producto {index + 1}</span>
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em]',
              badge.className
            )}
          >
            {BadgeIcon && <BadgeIcon className="size-3" />}
            {badge.label}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${uid}-nombre`} className={fieldLabel}>
              Nombre
            </label>
            <input
              id={`${uid}-nombre`}
              type="text"
              value={fields.nombre}
              maxLength={NAME_MAX}
              onChange={(event) => update('nombre')(event.target.value)}
              onBlur={flush}
              aria-invalid={errors.nombre ? true : undefined}
              className={cn(fieldBase, 'h-9', errors.nombre ? 'border-brand-borgona' : 'border-line-border')}
            />
            {errors.nombre && (
              <p role="alert" className="text-xs text-brand-borgona">
                {errors.nombre}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={`${uid}-categoria`} className={fieldLabel}>
              Categoría
            </label>
            <div className="relative">
              <select
                id={`${uid}-categoria`}
                value={fields.categoria}
                onChange={(event) => {
                  update('categoria')(event.target.value);
                  // A select is a single decision: no need to wait for more typing
                  flush();
                }}
                aria-invalid={errors.categoria ? true : undefined}
                className={cn(
                  fieldBase,
                  'h-9 appearance-none pr-9',
                  errors.categoria ? 'border-brand-borgona' : 'border-line-border'
                )}
              >
                <option value="">Sin categoría</option>
                {options.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink" />
            </div>
            {errors.categoria && (
              <p role="alert" className="text-xs text-brand-borgona">
                {errors.categoria}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-descripcion`} className={fieldLabel}>
            Descripción
          </label>
          <textarea
            id={`${uid}-descripcion`}
            rows={2}
            value={fields.descripcion}
            maxLength={DESCRIPTION_MAX}
            onChange={(event) => update('descripcion')(event.target.value)}
            onBlur={flush}
            aria-invalid={errors.descripcion ? true : undefined}
            className={cn(fieldBase, 'resize-y py-2.5 leading-snug', errors.descripcion ? 'border-brand-borgona' : 'border-line-border')}
          />
          {errors.descripcion && (
            <p role="alert" className="text-xs text-brand-borgona">
              {errors.descripcion}
            </p>
          )}
        </div>

        {/* Footer: what is still missing to publish (price, photo...) and the save state */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
          {missing.length > 0 ? (
            <p className="text-mute">
              <span className="font-semibold text-brand-ink">Falta: {describeMissing(missing)}.</span>{' '}
              <Link
                to={`/catalogo/${product._id}/editar`}
                className="font-semibold text-brand-borgona underline underline-offset-2 hover:text-brand-ink"
              >
                Completar
              </Link>
            </p>
          ) : (
            <span />
          )}
          <p
            role={status === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={cn(status === 'error' ? 'font-semibold text-brand-borgona' : 'text-mute')}
          >
            {errors.general ?? statusText[status]}
          </p>
        </div>
      </div>
    </li>
  );
}
