// Limits of the catalog. They match backend/src/catalog/catalog.constants.js
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
export const PHOTO_MAX_MB = 5;
export const PHOTO_MAX_COUNT = 5;
export const NAME_MIN = 2;
export const NAME_MAX = 100;
export const DESCRIPTION_MAX = 500;
export const PRICE_MAX_DIGITS = 9;

// Short names for the fields the backend reports as missing before publishing
export const MISSING_FIELD_LABELS: Record<string, string> = {
  nombre: 'nombre',
  descripcion: 'descripción',
  categoria: 'categoría',
  precio: 'precio',
  fotos: 'foto',
};
