import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import {
  ATTENTION_STATUS_OPTIONS,
  BUSINESS_STATUS_OPTIONS,
  EMPTY_FORM_VALUES,
  LIMITS,
  ZONE_OPTIONS
} from '../constants';
import { createEstablishment, getCategories } from '../services/establishmentService';
import type {
  Category,
  EstablishmentFormValues,
  FormErrors,
  SalesChannelType,
  SocialNetworkInput,
  TextFieldName
} from '../types';
import { buildPayload, validateEstablishmentForm } from '../validation';
import { Button, Input, Message, Select, Textarea } from '../../shared/components';
import { parseApiError } from '../../shared/utils/apiError';
import { SalesChannelsField } from './SalesChannelsField';
import { SocialNetworksField } from './SocialNetworksField';

type CategoriesStatus = 'loading' | 'ready' | 'error';

interface FeedbackMessage {
  variant: 'error' | 'warning';
  text: string;
}

// Order in which fields appear on screen: the first one with an error receives the focus
const FIELD_ORDER = [
  'nombre',
  'nit',
  'descripcion',
  'categoriaId',
  'direccion',
  'barrioSector',
  'zona',
  'telefono',
  'correo',
  'horario',
  'estadoAtencion',
  'estadoNegocio',
  'canalesVenta',
  'redesSociales'
];

// Every field container or input carries the id "est-<field>"; social network rows use "est-redesSociales-<index>"
const focusFirstError = (errors: FormErrors) => {
  const firstKey = FIELD_ORDER.map((field) =>
    Object.keys(errors).find((key) => key === field || key.startsWith(`${field}.`))
  ).find((key): key is string => key !== undefined);

  if (!firstKey) return;

  const elementId = `est-${firstKey.replace('.', '-')}`;
  document.getElementById(elementId)?.focus();
};

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="border-b border-line-default pb-2 font-display text-xl font-bold text-brand-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function EstablishmentForm() {
  const [values, setValues] = useState<EstablishmentFormValues>(EMPTY_FORM_VALUES);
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
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const setField = (field: TextFieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
  };

  const setChannels = (canalesVenta: SalesChannelType[]) => {
    setValues((current) => ({ ...current, canalesVenta }));
    clearError('canalesVenta');
  };

  // Row errors are indexed, so changing the list also drops the list-level and per-row errors
  const setNetworks = (redesSociales: SocialNetworkInput[]) => {
    setValues((current) => ({ ...current, redesSociales }));
    setErrors((current) =>
      Object.fromEntries(Object.entries(current).filter(([key]) => !key.startsWith('redesSociales')))
    );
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
      const response = await createEstablishment(buildPayload(values));
      setCreatedName(response.establecimiento?.nombre ?? values.nombre.trim());
      setValues(EMPTY_FORM_VALUES);
    } catch (error) {
      const parsed = parseApiError(error);

      // Field errors reported by the API (validation, unknown category, duplicated name)
      const serverErrors: FormErrors = {};
      parsed.errores.forEach((item) => {
        if (!(item.campo in serverErrors)) serverErrors[item.campo] = item.mensaje;
      });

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
        <Message variant="success" title="Establecimiento registrado correctamente">
          «{createdName}» ya quedó registrado y asociado a tu cuenta.
        </Message>

        <Button className="self-start" onClick={registerAnother}>
          Registrar otro establecimiento
        </Button>
      </div>
    );
  }

  const categoryOptions = categories.map((category) => ({ value: category.id, label: category.nombre }));

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-10">
      {feedback && <Message variant={feedback.variant}>{feedback.text}</Message>}

      <FormSection title="Información del negocio">
        <div className="grid gap-5 md:grid-cols-2">
          <Input
            {...bind('nombre')}
            label="Nombre del establecimiento"
            maxLength={LIMITS.nombre.max}
            autoComplete="organization"
          />
          <Input
            {...bind('nit')}
            label="NIT (opcional)"
            inputMode="numeric"
            placeholder="900123456-7"
            hint="Solo si tu negocio tiene NIT."
          />

          <Textarea
            {...bind('descripcion')}
            label="Descripción"
            className="md:col-span-2"
            maxLength={LIMITS.descripcion.max}
            hint={`${values.descripcion.length}/${LIMITS.descripcion.max} caracteres`}
          />

          <div className="flex flex-col gap-3 md:col-span-2 md:max-w-[50%]">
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
        </div>
      </FormSection>

      <FormSection title="Ubicación">
        <div className="grid gap-5 md:grid-cols-2">
          <Input {...bind('direccion')} label="Dirección" maxLength={LIMITS.direccion.max} autoComplete="street-address" />
          <Input {...bind('barrioSector')} label="Barrio o sector" maxLength={LIMITS.barrioSector.max} />
          <Select
            {...bind('zona')}
            label="Zona"
            options={ZONE_OPTIONS}
            placeholder="Selecciona una zona"
            hint="Punto fijo si atiendes siempre en el mismo lugar; móvil si te desplazas."
          />
        </div>
      </FormSection>

      <FormSection title="Contacto y horario">
        <div className="grid gap-5 md:grid-cols-2">
          <Input {...bind('telefono')} label="Teléfono" type="tel" inputMode="tel" autoComplete="tel" placeholder="3001234567" />
          <Input {...bind('correo')} label="Correo electrónico" type="email" autoComplete="email" placeholder="negocio@correo.com" />
          <Input
            {...bind('horario')}
            label="Horario de atención"
            className="md:col-span-2"
            maxLength={LIMITS.horario.max}
            placeholder="Lunes a sábado, 8:00 a. m. a 6:00 p. m."
          />
        </div>
      </FormSection>

      <FormSection title="Estado y canales de venta">
        <div className="grid gap-5 md:grid-cols-2">
          <Select
            {...bind('estadoAtencion')}
            label="Estado de atención"
            options={ATTENTION_STATUS_OPTIONS}
            placeholder="Selecciona un estado"
          />
          <Select
            {...bind('estadoNegocio')}
            label="Estado del negocio"
            options={BUSINESS_STATUS_OPTIONS}
            placeholder="Selecciona el estado actual"
            hint="Es el «pulso» que verán los ciudadanos."
          />
        </div>

        <SalesChannelsField
          selected={values.canalesVenta}
          onChange={setChannels}
          error={errors.canalesVenta}
        />

        <SocialNetworksField items={values.redesSociales} onChange={setNetworks} errors={errors} />
      </FormSection>

      <Button type="submit" size="lg" loading={submitting} className="self-start">
        {submitting ? 'Registrando...' : 'Registrar establecimiento'}
      </Button>
    </form>
  );
}
