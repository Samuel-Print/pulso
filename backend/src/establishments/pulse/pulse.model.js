const mongoose = require('mongoose');
const { BUSINESS_STATUSES } = require('../establishment.constants');

// History of pulsos: one row each time the business status changes.
// It feeds the "Historial de pulsos" list of the "Mi pulso" screen.
const pulseSchema = new mongoose.Schema(
  {
    establecimientoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Establishment', required: true },
    estadoNegocio: { type: String, required: true, enum: BUSINESS_STATUSES },
    // Note for the clients at the moment of the change
    mensaje: { type: String, trim: true, maxlength: 140, default: '' },
    fecha: { type: Date, default: Date.now }
  },
  { collection: 'pulsos', versionKey: false }
);

// The history is read newest first for one business
pulseSchema.index({ establecimientoId: 1, fecha: -1 });

module.exports = mongoose.models.Pulse || mongoose.model('Pulse', pulseSchema);