import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ATTENTION_STATUS_OPTIONS,
  EMPTY_FORM_VALUES,
  LIMITS,
  ZONE_OPTIONS
} from '../constants';
import { createEstablishment, getCategories, updateEstablishment } from '../services/establishmentService';
import type {
  BusinessStatus,
  Category,
  EstablishmentFormValues,
  FormErrors,
  OwnBusinessDetail,
  SalesChannelType,
  TextFieldName
} from '../types';
import { buildPayload, businessToFormValues, hasFormChanges, validateEstablishmentForm } from '../validation';
import { Button, Input, Message, Select, Textarea } from '../../shared/components';
import { parseApiError } from '../../shared/utils/apiError';
import { clearSession } from '../../auth/services/authStorage';
import { BusinessStatusField } from './BusinessStatusField';
import { EstablishmentPreview } from './EstablishmentPreview';
import { SalesChannelsField } from './SalesChannelsField';
import { SegmentedControl } from './SegmentedControl';

type CategoriesStatus = 'loading' | 'ready' | 'error';

interface FeedbackMessage {
  variant: 'error' | 'warning';
  text: string;
}

// Order in which fields appear on screen: the first one with an error receives the focus
const FIELD_ORDER = [
  'nombre',
  'descripcion',
  'categoriaId',
  'telefono',
  'direccion',
  'barrioSector',
  'correo',
  'horario',
  'zona',
  'estadoAtencion',
  'estadoNegocio',
  'canalesVenta',
  'instagram',
  'otraRed',
  'redesSociales'
];

// Every control or fieldset carries the id "est-<field>", so the first invalid one can be focused by id.
// Errors the API reports for social links (redesSociales.<i>) land on the first social input.
const focusFirstError = (errors: FormErrors) => {
  const firstKey = FIELD_ORDER.find((field) =>
    Object.keys(errors).some((key) => key === field || key.startsWith(`${field}.`))
  );

  if (!firstKey) return;

  const target = firstKey === 'redesSociales' ? 'instagram' : firstKey;
  document.getElementById(`est-${target}`)?.focus();
};

function FormCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-line-default bg-surface-white p-5 md:p-7">
      <h2 className="font-display text-xl font-bold text-brand-ink">{title}</h2>
      {children}
    </section>
  );
}

interface EstablishmentFormProps {
  // When present the form works in edit mode: it opens filled with this business and saves with PATCH.
  // Without it, it is the registration form.
  business?: OwnBusinessDetail;
  // Edit mode only: called with the business name once the changes were saved
  onSaved?: (name: string) => void;
}

export function EstablishmentForm({ business, onSaved }: EstablishmentFormProps = {}) {
  const navigate = useNavigate();
  // Values of the stored business (plus what the form cannot show but must keep); computed once
  const [initial] = useState(() => (business ? businessToFormValues(business) : null));
  const [values, setValues] = useState<EstablishmentFormValues>(() => initial?.values ?? EMPTY_FORM_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdName, setCreatedName] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesStatus, setCategoriesStatus] = useState<CategoriesStatus>('loading');
  // Incrementing this value triggers a new request for the categories
  const [categoriesAttempt, setCategoriesAttempt] = useState(0);

  // Loads the categories for the selector; the flag prevents updating state after unmounting
  useEffect(() => {
    let cancelled = false;

    getCategories()
      .then((list) => {
        if (cancelled) return;
        setCategories(list);
        setCategoriesStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setCategoriesStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [categoriesAttempt]);

  const retryCategories = () => {
    setCategoriesStatus('loading');
    setCategoriesAttempt((attempt) => attempt + 1);
  };

  // Editing a field clears its own error so the message disappears as soon as the person fixes it
  const clearError = (key: string) => {
    setErrors((current) => {
      const keys = Object.keys(current).filter((item) => item === key || item.startsWith(`${key}.`));
      if (keys.length === 0) return current;
      const next = { ...current };
      keys.forEach((item) => delete next[item]);
      return next;
    });
  };

  const setField = (field: TextFieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
    // Server errors on social links are indexed by row, so any edit of either link clears them
    if (field === 'instagram' || field === 'otraRed') clearError('redesSociales');
  };

  const setChannels = (canalesVenta: SalesChannelType[]) => {
    setValues((current) => ({ ...current, canalesVenta }));
    clearError('canalesVenta');
  };

  // Props shared by every single-value control: id, current value, error and change handler
  const bind = (field: TextFieldName) => ({
    id: `est-${field}`,
    value: values[field],
    error: errors[field],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setField(field, event.target.value)
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    // Edit mode: if nothing was modified there is nothing to save, so warn instead of sending a request
    if (business && initial && !hasFormChanges(values, initial.values)) {
      const text = 'Debes modificar al menos un dato del negocio antes de guardar.';
      setErrors({});
      setFeedback({ variant: 'warning', text });
      toast.warning('No hay cambios para guardar', { description: text });
      return;
    }

    // The same rules as the API run first, so most mistakes never need a request
    const clientErrors = validateEstablishmentForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFeedback({ variant: 'error', text: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.' });
      focusFirstError(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      if (business) {
        const response = await updateEstablishment(business._id, buildPayload(values, initial?.meta));
        onSaved?.(response.establecimiento?.nombre ?? values.nombre.trim());
      } else {
        const response = await createEstablishment(buildPayload(values));
        setCreatedName(response.establecimiento?.nombre ?? values.nombre.trim());
        setValues(EMPTY_FORM_VALUES);
      }
    } catch (error) {
      const parsed = parseApiError(error);

      // The session expired while the person was editing
      if (business && parsed.status === 401) {
        clearSession();
        navigate('/login', { replace: true });
        return;
      }

      // Field errors reported by the API (validation, unknown category, duplicated name)
      const serverErrors: FormErrors = {};
      parsed.errores.forEach((item) => {
        if (!(item.campo in serverErrors)) serverErrors[item.campo] = item.mensaje;
      });

      // Social link errors come indexed by row; the first one is shown under the Instagram field
      const socialKey = Object.keys(serverErrors).find((key) => key.startsWith('redesSociales'));
      if (socialKey && !serverErrors.instagram) serverErrors.instagram = serverErrors[socialKey];

      setErrors(serverErrors);
      setFeedback({ variant: 'error', text: parsed.mensaje });
      focusFirstError(serverErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const registerAnother = () => {
    setCreatedName(null);
    setFeedback(null);
    setErrors({});
  };

  if (createdName) {
    return (
      <div className="flex flex-col gap-5">
        <Message variant="success" title="Negocio registrado correctamente">
          «{createdName}» ya quedó registrado y asociado a tu cuenta.
        </Message>

        <Button className="self-start" onClick={registerAnother}>
          Registrar otro negocio
        </Button>
      </div>
    );
  }

  const categoryOptions = categories.map((category) => ({ value: category.id, label: category.nombre }));

  // Edit mode: the current category is always selectable, even while the list loads or if it is no longer
  // offered for new businesses, so opening the form never blanks it
  if (business?.categoriaId && business.categoria && !categoryOptions.some((o) => o.value === business.categoriaId)) {
    categoryOptions.unshift({ value: business.categoriaId, label: business.categoria });
  }

  const selectedCategory = categoryOptions.find((option) => option.value === values.categoriaId)?.label ?? '';

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        {feedback && <Message variant={feedback.variant}>{feedback.text}</Message>}

        <FormCard title="Datos del negocio">
          <div className="grid gap-5 md:grid-cols-2">
            <Input
              {...bind('nombre')}
              label="Nombre del negocio"
              className="md:col-span-2"
              maxLength={LIMITS.nombre.max}
              autoComplete="organization"
            />

            <Textarea
              {...bind('descripcion')}
              label="Descripción"
              className="md:col-span-2"
              maxLength={LIMITS.descripcion.max}
              hint={`${values.descripcion.length}/${LIMITS.descripcion.max} caracteres`}
            />

            <div className="flex flex-col gap-3">
              <Select
                {...bind('categoriaId')}
                label="Categoría"
                options={categoryOptions}
                placeholder={categoriesStatus === 'loading' ? 'Cargando categorías...' : 'Selecciona una categoría'}
                disabled={categoriesStatus !== 'ready'}
              />

              {categoriesStatus === 'error' && (
                <Message variant="warning">
                  No se pudieron cargar las categorías.{' '}
                  <button type="button" onClick={retryCategories} className="font-semibold underline">
                    Reintentar
                  </button>
                </Message>
              )}
            </div>

            <Input
              {...bind('telefono')}
              label="Teléfono"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="300 123 4567"
            />
            <Input {...bind('direccion')} label="Dirección" maxLength={LIMITS.direccion.max} autoComplete="street-address" />
            <Input {...bind('barrioSector')} label="Barrio" maxLength={LIMITS.barrioSector.max} />
            <Input
              {...bind('correo')}
              label="Correo"
              type="email"
              autoComplete="email"
              placeholder="negocio@correo.com"
            />
            <Input
              {...bind('horario')}
              label="Horario"
              maxLength={LIMITS.horario.max}
              placeholder="Lun a sáb · 8:00 a. m. – 6:00 p. m."
            />
          </div>
        </FormCard>

        <FormCard title="Zona y atención">
          <div className="grid gap-5 md:grid-cols-2">
            <SegmentedControl
              id="est-zona"
              legend="Zona"
              options={ZONE_OPTIONS}
              value={values.zona}
              onChange={(value) => setField('zona', value)}
              error={errors.zona}
            />
            <SegmentedControl
              id="est-estadoAtencion"
              legend="Atención"
              options={ATTENTION_STATUS_OPTIONS}
              value={values.estadoAtencion}
              onChange={(value) => setField('estadoAtencion', value)}
              error={errors.estadoAtencion}
            />
          </div>
        </FormCard>

        <FormCard title="Estado del negocio">
          <BusinessStatusField
            id="est-estadoNegocio"
            value={values.estadoNegocio}
            onChange={(value: BusinessStatus) => setField('estadoNegocio', value)}
            error={errors.estadoNegocio}
          />
        </FormCard>

        <FormCard title="Canales de venta">
          <SalesChannelsField
            id="est-canalesVenta"
            selected={values.canalesVenta}
            onChange={setChannels}
            error={errors.canalesVenta}
          />

          <div className="grid gap-5 md:grid-cols-2">
            <Input {...bind('instagram')} label="Instagram" placeholder="@mi_negocio" />
            <Input {...bind('otraRed')} label="Otra red o página web" placeholder="https://" />
          </div>
        </FormCard>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
        <p className="font-mono text-xs uppercase tracking-wider text-mute">Así te verá la ciudadanía</p>

        <EstablishmentPreview
          name={values.nombre}
          category={selectedCategory}
          neighborhood={values.barrioSector.trim()}
          businessStatus={values.estadoNegocio}
          channels={values.canalesVenta}
        />

        <Button type="submit" variant="accent" size="lg" fullWidth loading={submitting}>
          {submitting ? 'Guardando...' : business ? 'Guardar cambios' : 'Guardar negocio'}
        </Button>

        <Link
          to={business ? '/mis-negocios' : '/'}
          className="inline-flex h-12 items-center justify-center rounded-full border border-line-border text-base font-semibold text-brand-ink hover:bg-surface-chip"
        >
          Cancelar
        </Link>

        <p className="text-sm text-mute">
          {business
            ? 'Si cambias la dirección o el barrio, volveremos a ubicar tu negocio en el mapa.'
            : 'Podrás editar la información y cambiar el estado de tu negocio cuando quieras.'}
        </p>
      </aside>
    </form>
  );
}