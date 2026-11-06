const mongoose = require('mongoose');
const { ZONES, ATTENTION_STATUSES, BUSINESS_STATUSES } = require('../establishment.constants');

// Pure functions for the establishment filters (ADM-21, VEN-22 and CLI-04), so they are easy to test.
//
// Query string contract (all parameters are optional):
//   categoria       -> id of a category           (alias: categoriaId)
//   zona            -> punto_fijo | movil
//   estadoAtencion  -> abierto | cerrado
//   estadoNegocio   -> normal | parcial | solo_domicilios | cerrado_temporalmente | en_recuperacion
//
// Each parameter accepts one value ("zona=movil"), a comma list ("zona=movil,punto_fijo")
// or a repeated parameter ("zona=movil&zona=punto_fijo").
// Rule: different filters are combined with AND (criterion 6: several filters at the same time);
// several values of the SAME filter are combined with OR (movil OR punto_fijo).

const FILTER_FIELDS = Object.freeze([
  {
    param: 'categoria',
    aliases: ['categoriaId'],
    dbField: 'categoriaId',
    label: 'La categoría',
    isValid: (value) => mongoose.isValidObjectId(value) && /^[a-f\d]{24}$/i.test(value),
    hint: 'Usa el identificador de una categoría de la lista.'
  },
  {
    param: 'zona',
    dbField: 'zona',
    label: 'La zona',
    allowed: ZONES
  },
  {
    param: 'estadoAtencion',
    dbField: 'estadoAtencion',
    label: 'El estado de atención',
    allowed: ATTENTION_STATUSES
  },
  {
    param: 'estadoNegocio',
    dbField: 'estadoNegocio',
    label: 'El estado del negocio',
    allowed: BUSINESS_STATUSES
  }
]);

// "a,b" | ["a", "b,c"] | undefined  ->  ["a", "b", "c"] (trimmed, without empties or repeats).
// Returns null when a value is not text (for example an object), which blocks operator injection.
const toValueList = (raw) => {
  if (raw === undefined || raw === null) return [];
  const items = Array.isArray(raw) ? raw : [raw];
  if (items.some((item) => typeof item !== 'string')) return null;

  const values = items
    .flatMap((item) => item.split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  return [...new Set(values)];
};

const readRaw = (query, field) => {
  for (const name of [field.param, ...(field.aliases ?? [])]) {
    if (query[name] !== undefined) return query[name];
  }
  return undefined;
};

// Validates the query string and returns { errors, filters }.
// filters only has the parameters that were sent with a value, e.g. { zona: ['movil'] }.
const parseFilters = (query = {}) => {
  const errors = [];
  const filters = {};

  for (const field of FILTER_FIELDS) {
    const values = toValueList(readRaw(query, field));

    if (values === null) {
      errors.push({ campo: field.param, mensaje: `${field.label} tiene un formato no válido.` });
      continue;
    }
    if (values.length === 0) continue; // empty or missing filter: it is simply not applied

    const invalid = values.filter((value) =>
      field.allowed ? !field.allowed.includes(value) : !field.isValid(value)
    );

    if (invalid.length > 0) {
      errors.push({
        campo: field.param,
        mensaje: field.allowed
          ? `${field.label} no es válido. Valores permitidos: ${field.allowed.join(', ')}.`
          : `${field.label} no es válida. ${field.hint}`
      });
      continue;
    }

    filters[field.param] = values;
  }

  return { errors, filters };
};

// Builds the MongoDB filter. Disabled establishments are left out unless asked otherwise.
const buildFilterQuery = (filters = {}, { onlyActive = true } = {}) => {
  const query = {};
  if (onlyActive) query.activo = true;

  for (const field of FILTER_FIELDS) {
    const values = filters[field.param];
    if (!values || values.length === 0) continue;
    query[field.dbField] = values.length === 1 ? values[0] : { $in: values };
  }

  return query;
};

// Public format of a row of the filtered list: no ownerId, email or NIT.
const toListItem = (e) => ({
  id: String(e._id),
  nombre: e.nombre,
  categoria:
    e.categoriaId && typeof e.categoriaId === 'object'
      ? { id: String(e.categoriaId._id), nombre: e.categoriaId.nombre }
      : null,
  barrioSector: e.barrioSector,
  zona: e.zona,
  estadoAtencion: e.estadoAtencion,
  estadoNegocio: e.estadoNegocio,
  actualizadaEn: e.ultimaActualizacionPulso ?? e.fechaActualizacion ?? null
});

module.exports = { FILTER_FIELDS, parseFilters, buildFilterQuery, toListItem };