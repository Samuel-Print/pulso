const mongoose = require('mongoose');
const Establishment = require('../establishment.model');
const Pulse = require('./pulse.model');
const { BUSINESS_STATUSES } = require('../establishment.constants');

// Same limit as the "mensajePulso" field of the model and the front
const MESSAGE_MAX = 140;
// Rows shown in the history
const HISTORY_LIMIT = 5;

// Only a plain object is accepted as body (blocks arrays and operator injection)
const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

// PUT /api/establishments/propios/:id/pulso
// Saves a pulso: the business status, the note for the clients, or both.
// Only the owner can do it (someone else's establishment answers 404, like a missing one).
const updatePulse = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ mensaje: 'El identificador no es válido' });
    }

    const body = isPlainObject(req.body) ? req.body : {};
    const changes = {};
    const errores = [];

    if (body.estadoNegocio !== undefined) {
      if (typeof body.estadoNegocio !== 'string' || !BUSINESS_STATUSES.includes(body.estadoNegocio)) {
        errores.push({ campo: 'estadoNegocio', mensaje: 'Elige un estado válido para tu negocio.' });
      } else {
        changes.estadoNegocio = body.estadoNegocio;
      }
    }

    if (body.mensajePulso !== undefined) {
      if (typeof body.mensajePulso !== 'string') {
        errores.push({ campo: 'mensajePulso', mensaje: 'El mensaje debe ser un texto.' });
      } else if (body.mensajePulso.trim().length > MESSAGE_MAX) {
        errores.push({ campo: 'mensajePulso', mensaje: `El mensaje no puede superar los ${MESSAGE_MAX} caracteres.` });
      } else {
        changes.mensajePulso = body.mensajePulso.trim();
      }
    }

    if (errores.length > 0) {
      return res.status(400).json({
        mensaje: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.',
        errores
      });
    }

    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ mensaje: 'Envía el estado o el mensaje para actualizar tu pulso.' });
    }

    const establecimiento = await Establishment.findOne({ _id: id, propietarioId: req.user.id });
    if (!establecimiento) {
      return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
    }

    const statusChanged =
      changes.estadoNegocio !== undefined && changes.estadoNegocio !== establecimiento.estadoNegocio;
    const messageChanged =
      changes.mensajePulso !== undefined && changes.mensajePulso !== (establecimiento.mensajePulso ?? '');

    // Nothing really changed: answer with what is stored
    if (!statusChanged && !messageChanged) {
      return res.status(200).json({ mensaje: 'Tu pulso ya estaba actualizado', establecimiento });
    }

    establecimiento.set(changes);
    establecimiento.ultimaActualizacionPulso = new Date();
    // The history row of a status change is written by the model (post-save hook)
    await establecimiento.save();

    return res.status(200).json({ mensaje: 'Pulso actualizado correctamente', establecimiento });
  } catch (error) {
    console.error('Error al actualizar el pulso:', error.message);
    // Mongo explains why a document failed the collection validator in errInfo
    if (error.errInfo) {
      console.error(JSON.stringify(error.errInfo, null, 2));
    }
    return res.status(500).json({ mensaje: 'No se pudo actualizar tu pulso. Inténtalo de nuevo más tarde.' });
  }
};

// GET /api/establishments/propios/:id/pulsos
// Last status changes of an establishment owned by the logged-in user, newest first.
const listPulses = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ mensaje: 'El identificador no es válido' });
    }

    const isOwner = await Establishment.exists({ _id: id, propietarioId: req.user.id });
    if (!isOwner) {
      return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
    }

    const pulsos = await Pulse.find({ establecimientoId: id })
      .sort({ fecha: -1 })
      .limit(HISTORY_LIMIT)
      .select('estadoNegocio fecha')
      .lean();

    return res.status(200).json({
      pulsos: pulsos.map((pulso) => ({
        id: String(pulso._id),
        estadoNegocio: pulso.estadoNegocio,
        fecha: pulso.fecha
      }))
    });
  } catch (error) {
    console.error('Error al listar el historial de pulsos:', error.message);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

module.exports = { updatePulse, listPulses };