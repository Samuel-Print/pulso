const mongoose = require('mongoose');

const categoriaSchema = new mongoose.Schema(
  { nombre: String },
  { collection: 'categorias', strict: false }
);

module.exports =
  mongoose.models.Categoria || mongoose.model('Categoria', categoriaSchema);