const mongoose = require('mongoose');
const { ORIGINS, PUBLICATION_STATES, LIMITS } = require('./catalog.constants');

// The field names (in Spanish) mirror the $jsonSchema of the "productos" collection.
// If the validator in the database changes, this file must change too.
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

    // Public paths of the photos, e.g. "/uploads/productos/abc123.jpg"
    fotos: { type: [String], default: [] },

    origen: { type: String, required: true, enum: Object.values(ORIGINS) },
    estadoPublicacion: {
      type: String,
      required: true,
      enum: Object.values(PUBLICATION_STATES),
      default: PUBLICATION_STATES.DRAFT
    },
    // Products are deactivated, never deleted (RNF-13)
    activo: { type: Boolean, required: true, default: true }
  },
  {
    collection: 'productos',
    timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
    toJSON: { versionKey: false }
  }
);

// Most common queries: the catalog of an establishment filtered by status
productSchema.index({ establecimientoId: 1, estadoPublicacion: 1, activo: 1 });

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);