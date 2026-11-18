const mongoose = require('mongoose');
const Pulse = require('./pulse/pulse.model');
const {
  ZONES,
  ATTENTION_STATUSES,
  BUSINESS_STATUSES,
  SALES_CHANNEL_TYPES
} = require('./establishment.constants');

// Field names are in Spanish on purpose: they mirror the $jsonSchema validator of the
// "establecimientos" collection, which is the data contract shared by the whole team.
// If the validator in pulso_setup.js changes, change this file too.

const socialNetworkSchema = new mongoose.Schema(
  {
    red: { type: String, required: true, trim: true, maxlength: 30 },
    enlace: { type: String, required: true, trim: true, maxlength: 200 }
  },
  { _id: false }
);

const salesChannelSchema = new mongoose.Schema(
  {
    tipo: { type: String, required: true, enum: SALES_CHANNEL_TYPES },
    // The database requires the field to exist. It is an empty string for in-person sales
    // (no link) and for channels registered without a link (HU-06); HU-17 requires the
    // link for all the other channels.
    enlace: { type: String, trim: true, maxlength: 200, default: '' },
    activo: { type: Boolean, default: true }
  },
  { _id: false }
);

// GeoJSON point used by the map (CLI-06). MongoDB stores it as [longitude, latitude],
// the opposite order of Leaflet ([lat, lng]); the map service does the conversion.
const locationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], required: true },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (c) =>
          Array.isArray(c) &&
          c.length === 2 &&
          c[0] >= -180 && c[0] <= 180 &&
          c[1] >= -90 && c[1] <= 90,
        message: 'La ubicación debe ser [longitud, latitud] dentro de rango.'
      }
    }
  },
  { _id: false }
);


const establishmentSchema = new mongoose.Schema(
  {
    // HU-06, criterion 14: the establishment is linked to whoever registered it
    propietarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    nombre: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    // Optional NIT: only for businesses that have one
    nit: { type: String, trim: true },
    descripcion: { type: String, required: true, trim: true, maxlength: 500 },
    categoriaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    direccion: { type: String, required: true, trim: true, maxlength: 150 },
    barrioSector: { type: String, required: true, trim: true, maxlength: 80 },
    zona: { type: String, required: true, enum: ZONES },
    telefono: { type: String, required: true, trim: true, maxlength: 20 },
    correo: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    horario: { type: String, required: true, trim: true, maxlength: 200 },
    redesSociales: { type: [socialNetworkSchema], default: [] },
    estadoAtencion: { type: String, required: true, enum: ATTENTION_STATUSES },
    estadoNegocio: { type: String, required: true, enum: BUSINESS_STATUSES },
    // Short note for the clients ("Hoy despachando desde el centro"), written in "Mi pulso".
    // It must be in the schema: Mongoose silently drops any field that is not declared here
    mensajePulso: { type: String, trim: true, maxlength: 140, default: '' },
    // Date of the last update of the business status (the "pulso")
    ultimaActualizacionPulso: { type: Date },
    // Optional: an establishment without location simply does not appear on the map (CLI-06)
    ubicacion: { type: locationSchema },
    canalesVenta: { type: [salesChannelSchema], default: [] },
    // RNF-13: disabled establishments are kept, never deleted
    activo: { type: Boolean, required: true, default: true }
  },
  {
    collection: 'establecimientos',
    timestamps: { createdAt: 'fechaCreacion', updatedAt: 'fechaActualizacion' },
    toJSON: { versionKey: false }
  }
);

// The history of pulsos ("Historial de pulsos" in Mi pulso) is written here, so EVERY way of
// setting the business status leaves a row: registering the business, editing it and the pulso itself
establishmentSchema.pre('save', async function markPulse() {
  this.$locals.registrarPulso = this.isNew || this.isModified('estadoNegocio');
});

establishmentSchema.post('save', async function writePulse(doc) {
  if (!doc.$locals.registrarPulso) return;
  doc.$locals.registrarPulso = false;

  try {
    await Pulse.create({
      establecimientoId: doc._id,
      estadoNegocio: doc.estadoNegocio,
      mensaje: doc.mensajePulso ?? ''
    });
  } catch (error) {
    // The history is secondary: the business was already saved, so the request must not fail
    console.error('No se pudo guardar el historial del pulso:', error.message);
  }
});

module.exports =
  mongoose.models.Establishment ||
  mongoose.model('Establishment', establishmentSchema);