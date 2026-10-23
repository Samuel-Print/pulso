const mongoose = require('mongoose');

const establecimientoSchema = new mongoose.Schema(
  {
    propietarioId: { type: mongoose.Schema.Types.ObjectId },
    categoriaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Categoria' }
  },
  { collection: 'establecimientos', strict: false }
);

module.exports =
  mongoose.models.Establecimiento ||
  mongoose.model('Establecimiento', establecimientoSchema);