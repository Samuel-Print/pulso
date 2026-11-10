const mongoose = require('mongoose');
const { LIMITS, PHOTO_REQUIRED_TO_PUBLISH } = require('./catalog.constants');

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

// The price arrives as text (multipart/form-data) or as a number (JSON).
// Accepted format: digits with an optional decimal point (max. 2 decimals). No thousands separators.
const parsePrice = (raw) => {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  const text = String(raw).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
  return Number(text);
};

const validateText = (errors, campo, value, label, { min = 1, max }) => {
  if (typeof value !== 'string') {
    errors.push({ campo, mensaje: `${label} debe ser un texto.` });
    return undefined;
  }
  const clean = value.trim();
  if (clean.length < min) {
    errors.push({ campo, mensaje: `${label} debe tener al menos ${min} caracteres.` });
  } else if (clean.length > max) {
    errors.push({ campo, mensaje: `${label} no puede superar ${max} caracteres.` });
  }
  return clean;
};

// Validates the product fields sent by the seller/administrator.
//  partial: false -> creation (only "nombre" is required; the draft can be incomplete)
//  partial: true  -> edit (only the fields that come in the body are validated)
// COMPLETE information is required when publishing (getMissingFieldsForPublish), not here.
const validateProductInput = (body = {}, { partial = false } = {}) => {
  const errors = [];
  const data = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('nombre')) {
    if (isBlank(body.nombre)) {
      errors.push({ campo: 'nombre', mensaje: 'El nombre del producto es obligatorio.' });
    } else {
      data.nombre = validateText(errors, 'nombre', body.nombre, 'El nombre', { min: 2, max: LIMITS.NAME_MAX });
    }
  }

  if (has('descripcion') && !isBlank(body.descripcion)) {
    data.descripcion = validateText(errors, 'descripcion', body.descripcion, 'La descripción', {
      max: LIMITS.DESCRIPTION_MAX
    });
  } else if (partial && has('descripcion')) {
    data.descripcion = ''; // empty the field in an edit
  }

  if (has('categoria') && !isBlank(body.categoria)) {
    data.categoria = validateText(errors, 'categoria', body.categoria, 'La categoría', {
      max: LIMITS.CATEGORY_MAX
    });
  } else if (partial && has('categoria')) {
    data.categoria = '';
  }

  if (has('precio') && !isBlank(body.precio)) {
    const price = parsePrice(body.precio);
    if (Number.isNaN(price)) {
      errors.push({
        campo: 'precio',
        mensaje: 'El precio debe ser un número, sin puntos de miles ni símbolos. Ejemplo: 15000 o 15000.50.'
      });
    } else if (price <= 0) {
      errors.push({ campo: 'precio', mensaje: 'El precio debe ser mayor que cero.' });
    } else if (price > LIMITS.PRICE_MAX) {
      errors.push({ campo: 'precio', mensaje: 'El precio es demasiado alto.' });
    } else {
      data.precio = price;
    }
  }

  return { errors, data };
};

// Criterion 3: required fields before publishing.
// Returns the list of missing fields (empty = ready to publish).
const getMissingFieldsForPublish = (product) => {
  const missing = [];
  if (isBlank(product.nombre)) missing.push({ campo: 'nombre', mensaje: 'Falta el nombre.' });
  if (isBlank(product.descripcion)) missing.push({ campo: 'descripcion', mensaje: 'Falta la descripción.' });
  if (isBlank(product.categoria)) missing.push({ campo: 'categoria', mensaje: 'Falta la categoría.' });
  if (!(typeof product.precio === 'number' && product.precio > 0)) {
    missing.push({ campo: 'precio', mensaje: 'Falta el precio.' });
  }
  if (PHOTO_REQUIRED_TO_PUBLISH && !(Array.isArray(product.fotos) && product.fotos.length > 0)) {
    missing.push({ campo: 'fotos', mensaje: 'Falta al menos una foto.' });
  }
  return missing;
};

const isValidId = (id) => mongoose.isValidObjectId(id) && String(id).length === 24;

module.exports = { validateProductInput, getMissingFieldsForPublish, isValidId, parsePrice };