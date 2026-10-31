const mongoose = require('mongoose');
const {
  ZONES,
  ATTENTION_STATUSES,
  BUSINESS_STATUSES,
  SALES_CHANNEL_TYPES
} = require('./establishment.constants');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NIT_REGEX = /^(\d{9}-\d|\d{9,10})$/;
const PHONE_REGEX = /^\+?[\d\s-]+$/;
const SOCIAL_HANDLE_REGEX = /^@[\w.]{2,50}$/;

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

// Only http(s) links are accepted; schemes such as javascript: are discarded
const isHttpUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// Validates the HU-06 data (register an establishment) for both Admin and Seller (RS-05).
// The field names are the ones of the "establecimientos" collection.
// Returns:
//   - errors: list of { campo, mensaje }, saying what failed and how to fix it (RNF-11)
//   - data:   clean object with ONLY the allowed fields, already trimmed.
// Any other body field (propietarioId, activo, _id...) is ignored. Since every value must be
// a string or a list of plain values, MongoDB operator injection such as { "$gt": "" } is blocked.
// Error messages are user-facing, so they are in Spanish.
const validateEstablishmentRegistration = (body) => {
  const errors = [];
  const data = {};
  const input = isPlainObject(body) ? body : {};

  const addError = (campo, mensaje) => errors.push({ campo, mensaje });

  // Reads a text field. Returns '' if missing, and undefined (plus an error) if not a string.
  const readText = (field) => {
    const value = input[field];
    if (value === undefined || value === null) return '';
    if (typeof value !== 'string') {
      addError(field, `El campo "${field}" debe ser un texto.`);
      return undefined;
    }
    return value.trim();
  };

  const requiredText = (field, label, { min = 1, max }) => {
    const value = readText(field);
    if (value === undefined) return;
    if (!value) return addError(field, `${label} es obligatorio.`);
    if (value.length < min) {
      return addError(field, `${label} debe tener al menos ${min} caracteres.`);
    }
    if (value.length > max) {
      return addError(field, `${label} no puede superar los ${max} caracteres.`);
    }
    data[field] = value;
  };

  const requiredOption = (field, label, allowed) => {
    const value = readText(field);
    if (value === undefined) return;
    if (!value) return addError(field, `${label} es obligatorio.`);
    if (!allowed.includes(value)) {
      return addError(field, `${label} no es válido. Elige una de estas opciones: ${allowed.join(', ')}.`);
    }
    data[field] = value;
  };

  // Name
  requiredText('nombre', 'El nombre del establecimiento', { min: 2, max: 100 });

  // NIT (optional)
  const nit = readText('nit');
  if (nit) {
    if (!NIT_REGEX.test(nit)) {
      addError('nit', 'El NIT no es válido. Escríbelo solo con números, por ejemplo 900123456 o 900123456-7.');
    } else {
      data.nit = nit;
    }
  }

  // Description
  requiredText('descripcion', 'La descripción', { min: 10, max: 500 });

  // Category (the controller also checks that it exists and is active in the database)
  const categoriaId = readText('categoriaId');
  if (categoriaId !== undefined) {
    if (!categoriaId) {
      addError('categoriaId', 'Debes seleccionar una categoría.');
    } else if (!mongoose.isValidObjectId(categoriaId)) {
      addError('categoriaId', 'La categoría seleccionada no es válida. Elige una de la lista.');
    } else {
      data.categoriaId = categoriaId;
    }
  }

  // Address and neighborhood. The database requires both for every establishment.
  requiredText('direccion', 'La dirección', { min: 2, max: 150 });
  requiredText('barrioSector', 'El barrio o sector', { min: 2, max: 80 });

  // Zone
  requiredOption('zona', 'La zona', ZONES);

  // Phone and email
  const telefono = readText('telefono');
  if (telefono !== undefined) {
    const digits = telefono.replace(/\D/g, '');
    if (!telefono) {
      addError('telefono', 'El teléfono es obligatorio.');
    } else if (!PHONE_REGEX.test(telefono) || digits.length < 7 || digits.length > 15) {
      addError('telefono', 'El teléfono no es válido. Usa entre 7 y 15 dígitos, por ejemplo 3001234567.');
    } else {
      data.telefono = telefono;
    }
  }

  const correo = readText('correo');
  if (correo !== undefined) {
    if (!correo) {
      addError('correo', 'El correo electrónico es obligatorio.');
    } else if (correo.length > 120 || !EMAIL_REGEX.test(correo)) {
      addError('correo', 'El correo electrónico no es válido. Revisa que tenga el formato nombre@dominio.com.');
    } else {
      data.correo = correo.toLowerCase();
    }
  }

  // Schedule
  requiredText('horario', 'El horario de atención', { min: 3, max: 200 });

  // Social networks (optional): list of { red, enlace }
  const networks = input.redesSociales;
  if (networks !== undefined && networks !== null) {
    if (!Array.isArray(networks) || networks.length > 10) {
      addError('redesSociales', 'Las redes sociales deben enviarse como una lista de máximo 10 elementos.');
    } else {
      data.redesSociales = [];
      networks.forEach((item, i) => {
        const red = isPlainObject(item) && typeof item.red === 'string' ? item.red.trim() : '';
        const enlace = isPlainObject(item) && typeof item.enlace === 'string' ? item.enlace.trim() : '';
        const isValidLink =
          enlace.length >= 3 &&
          enlace.length <= 200 &&
          (SOCIAL_HANDLE_REGEX.test(enlace) || isHttpUrl(enlace));

        if (!red || red.length > 30 || !isValidLink) {
          addError(
            'redesSociales',
            `La red social n.º ${i + 1} no es válida. Indica el nombre de la red (máx. 30 caracteres) y un enlace que empiece por https:// o un usuario como @mi_negocio.`
          );
        } else {
          data.redesSociales.push({ red, enlace });
        }
      });
    }
  } else {
    data.redesSociales = [];
  }

  // Statuses
  requiredOption('estadoAtencion', 'El estado de atención', ATTENTION_STATUSES);
  requiredOption('estadoNegocio', 'El estado del negocio', BUSINESS_STATUSES);

  // Sales channels (at least one). Each item can be { tipo, enlace? } or just the type as text.
  // The link is optional here: linking the platforms belongs to HU-16.
  const channels = input.canalesVenta;
  if (!Array.isArray(channels) || channels.length === 0) {
    addError('canalesVenta', 'Debes seleccionar al menos un canal de venta.');
  } else if (channels.length > 20) {
    addError('canalesVenta', 'Seleccionaste demasiados canales de venta.');
  } else {
    const seen = new Set();
    data.canalesVenta = [];

    channels.forEach((item, i) => {
      const raw = typeof item === 'string' ? { tipo: item } : item;
      const tipo = isPlainObject(raw) && typeof raw.tipo === 'string' ? raw.tipo.trim() : '';

      if (!SALES_CHANNEL_TYPES.includes(tipo)) {
        return addError(
          'canalesVenta',
          `El canal de venta n.º ${i + 1} no es válido. Elige entre: ${SALES_CHANNEL_TYPES.join(', ')}.`
        );
      }

      let enlace = '';
      if (raw.enlace !== undefined && raw.enlace !== null) {
        enlace = typeof raw.enlace === 'string' ? raw.enlace.trim() : null;
        if (enlace === null || (enlace && (enlace.length > 200 || !isHttpUrl(enlace)))) {
          return addError(
            'canalesVenta',
            `El enlace del canal "${tipo}" no es válido. Debe empezar por https:// o dejarse vacío.`
          );
        }
      }

      // The same channel type is only stored once
      if (!seen.has(tipo)) {
        seen.add(tipo);
        data.canalesVenta.push({ tipo, enlace, activo: true });
      }
    });
  }

  return { errors, data };
};

// Fields a seller or admin may change after registering (ADM-14, VEN-15).
// The NIT, the owner and the active flag are not editable here.
const EDITABLE_FIELDS = [
  'nombre',
  'descripcion',
  'categoriaId',
  'direccion',
  'barrioSector',
  'zona',
  'telefono',
  'correo',
  'horario',
  'redesSociales',
  'estadoAtencion',
  'estadoNegocio',
  'canalesVenta'
];

// Validates a partial update. Only the editable fields present in the body are changed.
// To reuse every registration rule, the body is laid over the stored values and the merged object
// is validated as a whole; errors on fields that were not sent are ignored, so old records that do
// not meet today's rules can still be edited one field at a time.
// `current` is the stored establishment as a plain object.
// Returns { errors, data, sent }: data holds only the sent fields, clean; sent lists their names.
const validateEstablishmentUpdate = (body, current) => {
  const input = isPlainObject(body) ? body : {};
  const sent = EDITABLE_FIELDS.filter((field) => input[field] !== undefined);

  if (sent.length === 0) {
    return {
      errors: [{ campo: 'general', mensaje: 'Envía al menos un campo para actualizar.' }],
      data: {},
      sent
    };
  }

  const stored = {
    nombre: current.nombre,
    descripcion: current.descripcion,
    categoriaId: String(current.categoriaId?._id ?? current.categoriaId),
    direccion: current.direccion,
    barrioSector: current.barrioSector,
    zona: current.zona,
    telefono: current.telefono,
    correo: current.correo,
    horario: current.horario,
    redesSociales: current.redesSociales ?? [],
    estadoAtencion: current.estadoAtencion,
    estadoNegocio: current.estadoNegocio,
    canalesVenta: (current.canalesVenta ?? []).map(({ tipo, enlace }) => ({ tipo, enlace }))
  };

  const merged = { ...stored };
  sent.forEach((field) => {
    // null is treated as an empty value so the field fails its own "required" rule
    merged[field] = input[field] === null ? '' : input[field];
  });

  const { errors, data } = validateEstablishmentRegistration(merged);
  const sentErrors = errors.filter((error) => sent.includes(error.campo));

  const changes = {};
  sent.forEach((field) => {
    if (data[field] !== undefined) changes[field] = data[field];
  });

  return { errors: sentErrors, data: changes, sent };
};

module.exports = { validateEstablishmentRegistration, validateEstablishmentUpdate };
