import {
  ATTENTION_STATUS_OPTIONS,
  BUSINESS_STATUS_OPTIONS,
  LIMITS,
  OTHER_NETWORK_NAME,
  SALES_CHANNEL_OPTIONS,
  ZONE_OPTIONS
} from './constants';
import type {
  CreateEstablishmentPayload,
  EstablishmentFormValues,
  FormErrors,
  OwnBusinessDetail,
  SalesChannelType,
  SocialNetworkInput
} from './types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^\+?[\d\s-]+$/;
const SOCIAL_HANDLE_REGEX = /^@[\w.]{2,50}$/;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const SOCIAL_LINK_MESSAGE = 'Escribe un usuario como @mi_negocio o un enlace que empiece por https://.';

// Only http(s) links are accepted as web addresses
const isHttpUrl = (value: string): boolean => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// A social link is valid as a @handle or as an http(s) address of a reasonable length
const isValidSocialLink = (value: string): boolean =>
  value.length >= 3 &&
  value.length <= LIMITS.redLink &&
  (SOCIAL_HANDLE_REGEX.test(value) || isHttpUrl(value));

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

  if (!values.categoriaId) errors.categoriaId = 'Debes seleccionar una categoría.';
  else if (!OBJECT_ID_REGEX.test(values.categoriaId)) {
    errors.categoriaId = 'La categoría seleccionada no es válida. Elige una de la lista.';
  }

  if (!values.zona) errors.zona = 'Selecciona la zona.';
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

  if (!values.estadoAtencion) errors.estadoAtencion = 'Selecciona si hoy estás abierto o cerrado.';
  else if (!ATTENTION_STATUS_OPTIONS.some((option) => option.value === values.estadoAtencion)) {
    errors.estadoAtencion = 'El estado de atención no es válido.';
  }

  if (!values.estadoNegocio) errors.estadoNegocio = 'Selecciona el estado de tu negocio.';
  else if (!BUSINESS_STATUS_OPTIONS.some((option) => option.value === values.estadoNegocio)) {
    errors.estadoNegocio = 'El estado del negocio no es válido.';
  }

  if (values.canalesVenta.length === 0) {
    errors.canalesVenta = 'Debes seleccionar al menos un canal de venta.';
  }

  // Both social links are optional; they are only checked when something was typed
  const instagram = values.instagram.trim();
  if (instagram && !isValidSocialLink(instagram)) errors.instagram = SOCIAL_LINK_MESSAGE;

  const otraRed = values.otraRed.trim();
  if (otraRed && !isValidSocialLink(otraRed)) errors.otraRed = SOCIAL_LINK_MESSAGE;

  return errors;
}

// Normalizes the values the way buildPayload sends them, so that spaces or letter case alone
// never count as a change when comparing against the stored business.
const normalizeForCompare = (values: EstablishmentFormValues) => ({
  nombre: values.nombre.trim(),
  descripcion: values.descripcion.trim(),
  categoriaId: values.categoriaId,
  direccion: values.direccion.trim(),
  barrioSector: values.barrioSector.trim(),
  zona: values.zona,
  telefono: values.telefono.trim(),
  correo: values.correo.trim().toLowerCase(),
  horario: values.horario.trim(),
  estadoAtencion: values.estadoAtencion,
  estadoNegocio: values.estadoNegocio,
  instagram: values.instagram.trim(),
  otraRed: values.otraRed.trim(),
  canalesVenta: [...values.canalesVenta].sort().join(',')
});

// true when the form values differ from the stored ones (edit mode: nothing to save otherwise)
export function hasFormChanges(current: EstablishmentFormValues, initial: EstablishmentFormValues): boolean {
  const a = normalizeForCompare(current);
  const b = normalizeForCompare(initial);
  return (Object.keys(a) as (keyof typeof a)[]).some((key) => a[key] !== b[key]);
}

// What the form cannot show but must keep when a business is edited, so saving never loses data
export interface EditMeta {
  // Original name of the "other network" link (e.g. "Facebook"), kept instead of the generic one
  otherNetworkName: string;
  // Social links beyond Instagram and the "other" one
  extraNetworks: SocialNetworkInput[];
  // Channels the form has no pill for (e.g. Rappi): they stay linked
  preservedChannels: SalesChannelType[];
}

// Turns a stored business into the values of the form, so the edit screen opens with everything filled in.
// The two social inputs take the Instagram link and the first other link; anything else goes to `meta`.
export function businessToFormValues(business: OwnBusinessDetail): {
  values: EstablishmentFormValues;
  meta: EditMeta;
} {
  const networks = business.redesSociales ?? [];
  const instagramIndex = networks.findIndex((network) => (network.red ?? '').trim().toLowerCase() === 'instagram');
  const instagram = instagramIndex >= 0 ? networks[instagramIndex] : undefined;
  const [other, ...extraNetworks] = networks.filter((_, index) => index !== instagramIndex);

  const types = (business.canalesVenta ?? []).map((channel) => channel.tipo);
  const hasPill = (type: SalesChannelType) => SALES_CHANNEL_OPTIONS.some((option) => option.value === type);

  return {
    values: {
      nombre: business.nombre ?? '',
      descripcion: business.descripcion ?? '',
      categoriaId: business.categoriaId ?? '',
      direccion: business.direccion ?? '',
      barrioSector: business.barrioSector ?? '',
      zona: business.zona ?? '',
      telefono: business.telefono ?? '',
      correo: business.correo ?? '',
      horario: business.horario ?? '',
      estadoAtencion: business.estadoAtencion ?? '',
      estadoNegocio: business.estadoNegocio ?? '',
      instagram: instagram?.enlace ?? '',
      otraRed: other?.enlace ?? '',
      canalesVenta: types.filter(hasPill)
    },
    meta: {
      otherNetworkName: other?.red ?? OTHER_NETWORK_NAME,
      extraNetworks,
      preservedChannels: types.filter((type) => !hasPill(type))
    }
  };
}

// Builds the request body: trimmed text and the social links that were filled in, as { red, enlace } items.
// When editing, `meta` adds back what the form does not show (see EditMeta).
export function buildPayload(values: EstablishmentFormValues, meta?: EditMeta): CreateEstablishmentPayload {
  const redesSociales: SocialNetworkInput[] = [];
  const instagram = values.instagram.trim();
  const otraRed = values.otraRed.trim();

  if (instagram) redesSociales.push({ red: 'Instagram', enlace: instagram });
  if (otraRed) redesSociales.push({ red: meta?.otherNetworkName || OTHER_NETWORK_NAME, enlace: otraRed });
  meta?.extraNetworks.forEach((network) => redesSociales.push(network));

  return {
    nombre: values.nombre.trim(),
    descripcion: values.descripcion.trim(),
    categoriaId: values.categoriaId,
    direccion: values.direccion.trim(),
    barrioSector: values.barrioSector.trim(),
    zona: values.zona,
    telefono: values.telefono.trim(),
    correo: values.correo.trim().toLowerCase(),
    horario: values.horario.trim(),
    redesSociales,
    estadoAtencion: values.estadoAtencion,
    estadoNegocio: values.estadoNegocio,
    canalesVenta: [...values.canalesVenta, ...(meta?.preservedChannels ?? [])]
  };
}