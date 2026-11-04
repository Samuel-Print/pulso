// Valores permitidos y límites del catálogo (HU-11).
// Coinciden con el $jsonSchema de la colección "productos".

const ORIGINS = Object.freeze({ MANUAL: 'manual', AI: 'ia' });

const PUBLICATION_STATES = Object.freeze({
  DRAFT: 'borrador',
  APPROVED: 'aprobado',
  PUBLISHED: 'publicado'
});

const LIMITS = Object.freeze({
  NAME_MAX: 100,
  DESCRIPTION_MAX: 500,
  CATEGORY_MAX: 60,
  PRICE_MAX: 999999999,
  MAX_PHOTOS: 5,
  MAX_PHOTO_BYTES: 5 * 1024 * 1024 // 5 MB por foto
});

// Si el negocio decide que la foto es opcional para publicar, cambiar a false
const PHOTO_REQUIRED_TO_PUBLISH = true;

const ALLOWED_IMAGE_TYPES = Object.freeze({
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
});

// Carpeta (relativa a backend/) y ruta pública donde quedan las fotos
const UPLOAD_SUBDIR = 'uploads/productos';
const PUBLIC_PHOTO_PREFIX = '/uploads/productos/';

module.exports = {
  ORIGINS,
  PUBLICATION_STATES,
  LIMITS,
  PHOTO_REQUIRED_TO_PUBLISH,
  ALLOWED_IMAGE_TYPES,
  UPLOAD_SUBDIR,
  PUBLIC_PHOTO_PREFIX
};