// Allowed values and catalog limits (HU-11).
// They match the $jsonSchema of the 'productos' collection.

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
  MAX_PHOTO_BYTES: 5 * 1024 * 1024 // 5 MB per photo
});

// If the business decides a photo is optional to publish, change this to false
const PHOTO_REQUIRED_TO_PUBLISH = true;

const ALLOWED_IMAGE_TYPES = Object.freeze({
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
});

// Folder (relative to backend/) and public path where the photos are stored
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