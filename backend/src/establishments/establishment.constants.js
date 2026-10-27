// Allowed values for the selection fields of an establishment (HU-06).
// They match the $jsonSchema validator of the "establecimientos" collection
// (created by pulso_setup.js), so they are stored in Spanish codes exactly as the database expects.
// The frontend is in charge of showing friendly labels (e.g. "solo_domicilios" -> "Solo domicilios").

const ZONES = Object.freeze(['punto_fijo', 'movil']);

const ATTENTION_STATUSES = Object.freeze(['abierto', 'cerrado']);

const BUSINESS_STATUSES = Object.freeze([
  'normal',
  'parcial',
  'solo_domicilios',
  'cerrado_temporalmente',
  'en_recuperacion'
]);

const SALES_CHANNEL_TYPES = Object.freeze([
  'domicilios',
  'whatsapp',
  'instagram',
  'web',
  'rappi',
  'presencial'
]);

module.exports = {
  ZONES,
  ATTENTION_STATUSES,
  BUSINESS_STATUSES,
  SALES_CHANNEL_TYPES
};
