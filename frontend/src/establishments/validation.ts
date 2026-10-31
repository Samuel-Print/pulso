import { ATTENTION_STATUS_OPTIONS, BUSINESS_STATUS_OPTIONS, LIMITS, ZONE_OPTIONS } from './constants';
import type { CreateEstablishmentPayload, EstablishmentFormValues, FormErrors } from './types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NIT_REGEX = /^(\d{9}-\d|\d{9,10})$/;
const PHONE_REGEX = /^\+?[\d\s-]+$/;
const SOCIAL_HANDLE_REGEX = /^@[\w.]{2,50}$/;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

// Only http(s) links are accepted as web addresses
const isHttpUrl = (value: string): boolean => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// A social network row is valid when it has a short name and either a @handle or an http(s) link
const isValidSocialNetwork = (red: string, enlace: string): boolean =>
  red.length > 0 &&
  red.length <= LIMITS.redName &&
  enlace.length >= 3 &&
  enlace.length <= LIMITS.redLink &&
  (SOCIAL_HANDLE_REGEX.test(enlace) || isHttpUrl(enlace));

// Social network rows with both inputs empty are treated as not filled in and are not sent
export const hasContent = (row: { red: string; enlace: string }): boolean =>
  row.red.trim() !== '' || row.enlace.trim() !== '';

// Applies the same rules as the API, returning one message per invalid field.
// An empty result means the form can be submitted.
export function validateEstablishmentForm(values: EstablishmentFormValues): FormErrors {
  const errors: FormErrors = {};

  const checkText = (
    field: 'nombre' | 'descripcion' | 'direccion' | 'barrioSector' | 'horario',
    label: string
  ) => {
    const { min, max } = LIMITS[field];
    const value = values[field].trim();

    if (!value) errors[field] = `${label} es obligatorio.`;
    else if (value.length < min) errors[field] = `${label} debe tener al menos ${min} caracteres.`;
    else if (value.length > max) errors[field] = `${label} no puede superar los ${max} caracteres.`;
  };

  checkText('nombre', 'El nombre del establecimiento');
  checkText('descripcion', 'La descripción');
  checkText('direccion', 'La dirección');
  checkText('barrioSector', 'El barrio o sector');
  checkText('horario', 'El horario de atención');

  const nit = values.nit.trim();
  if (nit && !NIT_REGEX.test(nit)) {
    errors.nit = 'El NIT no es válido. Escríbelo solo con números, por ejemplo 900123456 o 900123456-7.';
  }

  if (!values.categoriaId) errors.categoriaId = 'Debes seleccionar una categoría.';
  else if (!OBJECT_ID_REGEX.test(values.categoriaId)) {
    errors.categoriaId = 'La categoría seleccionada no es válida. Elige una de la lista.';
  }

  if (!values.zona) errors.zona = 'La zona es obligatoria.';
  else if (!ZONE_OPTIONS.some((option) => option.value === values.zona)) {
    errors.zona = 'La zona no es válida.';
  }

  const telefono = values.telefono.trim();
  const phoneDigits = telefono.replace(/\D/g, '');
  if (!telefono) errors.telefono = 'El teléfono es obligatorio.';
  else if (!PHONE_REGEX.test(telefono) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.telefono = 'El teléfono no es válido. Usa entre 7 y 15 dígitos, por ejemplo 3001234567.';
  }

  const correo = values.correo.trim();
  if (!correo) errors.correo = 'El correo electrónico es obligatorio.';
  else if (correo.length > 120 || !EMAIL_REGEX.test(correo)) {
    errors.correo = 'El correo electrónico no es válido. Revisa que tenga el formato nombre@dominio.com.';
  }

  if (!values.estadoAtencion) errors.estadoAtencion = 'El estado de atención es obligatorio.';
  else if (!ATTENTION_STATUS_OPTIONS.some((option) => option.value === values.estadoAtencion)) {
    errors.estadoAtencion = 'El estado de atención no es válido.';
  }

  if (!values.estadoNegocio) errors.estadoNegocio = 'El estado del negocio es obligatorio.';
  else if (!BUSINESS_STATUS_OPTIONS.some((option) => option.value === values.estadoNegocio)) {
    errors.estadoNegocio = 'El estado del negocio no es válido.';
  }

  if (values.canalesVenta.length === 0) {
    errors.canalesVenta = 'Debes seleccionar al menos un canal de venta.';
  }

  values.redesSociales.forEach((row, index) => {
    if (!hasContent(row)) return;

    if (!isValidSocialNetwork(row.red.trim(), row.enlace.trim())) {
      errors[`redesSociales.${index}`] =
        'Indica el nombre de la red (máx. 30 caracteres) y un enlace que empiece por https:// o un usuario como @mi_negocio.';
    }
  });

  return errors;
}

// Builds the request body: trimmed text, the optional NIT only when present,
// and without the social network rows left empty.
export function buildPayload(values: EstablishmentFormValues): CreateEstablishmentPayload {
  const nit = values.nit.trim();

  return {
    nombre: values.nombre.trim(),
    ...(nit ? { nit } : {}),
    descripcion: values.descripcion.trim(),
    categoriaId: values.categoriaId,
    direccion: values.direccion.trim(),
    barrioSector: values.barrioSector.trim(),
    zona: values.zona,
    telefono: values.telefono.trim(),
    correo: values.correo.trim().toLowerCase(),
    horario: values.horario.trim(),
    redesSociales: values.redesSociales
      .filter(hasContent)
      .map((row) => ({ red: row.red.trim(), enlace: row.enlace.trim() })),
    estadoAtencion: values.estadoAtencion,
    estadoNegocio: values.estadoNegocio,
    canalesVenta: values.canalesVenta
  };
}
