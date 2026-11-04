const mongoose = require('mongoose');
const { ORIGINS, PUBLICATION_STATES, LIMITS } = require('./catalog.constants');

// Los nombres de campo (en español) reflejan el $jsonSchema de la colección "productos".
// Si cambia el validador en la base de datos, cambia también este archivo.
const productSchema = new mongoose.Schema(
  {
    establecimientoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Establishment',
      required: true,
      index: true
    },
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: LIMITS.NAME_MAX },
    descripcion: { type: String, trim: true, maxlength: LIMITS.DESCRIPTION_MAX },
    categoria: { type: String, trim: true, maxlength: LIMITS.CATEGORY_MAX },

    precio: { type: Number, min: 0, max: LIMITS.PRICE_MAX },
    creadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Rutas públicas de las fotos, ej. "/uploads/productos/abc123.jpg"
    fotos: { type: [String], default: [] },

    origen: { type: String, required: true, enum: Object.values(ORIGINS) },
    estadoPublicacion: {
      type: String,
      required: true,
      enum: Object.values(PUBLICATION_STATES),
      default: PUBLICATION_STATES.DRAFT
    },
    // Los productos se desactivan, nunca se borran (RNF-13)
    activo: { type: Boolean, required: true, default: true },

    // Se llena al publicar (criterio 4)
    fechaPublicacion: { type: Date }
  },
  {
    collection: 'productos',
    timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
    toJSON: { versionKey: false }
  }
);

// Consultas más comunes: catálogo de un establecimiento filtrado por estado
productSchema.index({ establecimientoId: 1, estadoPublicacion: 1, activo: 1 });

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);