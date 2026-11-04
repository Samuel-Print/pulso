// Categories shown in the manual product form.
// TODO: replace with the real categories once the catalog backend exposes them
export const PRODUCT_CATEGORIES = [
  { value: 'panaderia', label: 'Panadería' },
  { value: 'cafe', label: 'Café y bebidas' },
  { value: 'comida', label: 'Comidas' },
  { value: 'postres', label: 'Postres' },
  { value: 'otros', label: 'Otros' },
];

// Limits of the product photo (only used to show the hint under the upload button)
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
export const PHOTO_MAX_MB = 5;
