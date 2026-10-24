const mongoose = require('mongoose');

// Read-only model over the existing "categorias" collection (created by pulso_setup.js).
// Documents look like { _id, nombre, activa }. Only the fields needed to check that
// a category exists and is active are declared.
const categorySchema = new mongoose.Schema(
  {
    nombre: String,
    activa: Boolean
  },
  { collection: 'categorias' }
);

module.exports = mongoose.models.Category || mongoose.model('Category', categorySchema);
