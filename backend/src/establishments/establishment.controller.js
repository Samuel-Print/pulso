const mongoose = require('mongoose');
const Establishment = require('./establishment.model');
const Category = require('./category.model');
const { validateEstablishmentRegistration } = require('./establishment.validator');

// The user id travels in the JWT. "id", "_id" or "sub" are accepted.
const getUserId = (user) => {
  const id = user?.id ?? user?._id ?? user?.sub;
  return mongoose.isValidObjectId(id) ? String(id) : null;
};

// HU-06 (Admin and Seller): register an establishment owned by the logged-in user.
// POST /api/establishments
// Response bodies use "mensaje" (like verifyToken) so the frontend reads one format.
// Messages are user-facing, so they are in Spanish.
const createEstablishment = async (req, res) => {
  try {
    // Criterion 14: the establishment is linked to whoever registers it
    const propietarioId = getUserId(req.user);
    if (!propietarioId) {
      return res.status(401).json({
        mensaje: 'No se pudo identificar al usuario. Inicia sesión de nuevo.'
      });
    }

    // Criterion 13: validate required fields and data formats
    const { errors, data } = validateEstablishmentRegistration(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        mensaje: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.',
        errores: errors
      });
    }

    // Criterion 4: the category must be one of the active categories of the system
    const categoryAvailable = await Category.exists({ _id: data.categoriaId, activa: true });
    if (!categoryAvailable) {
      return res.status(400).json({
        mensaje: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.',
        errores: [
          {
            campo: 'categoriaId',
            mensaje: 'La categoría seleccionada no existe o no está disponible. Elige una de la lista.'
          }
        ]
      });
    }

    // Avoid registering the same establishment twice (same owner and name,
    // ignoring case and accents)
    const isDuplicate = await Establishment.exists({
      propietarioId,
      nombre: data.nombre
    }).collation({ locale: 'es', strength: 1 });
    if (isDuplicate) {
      return res.status(409).json({
        mensaje: 'Ya tienes un establecimiento registrado con ese nombre. Usa otro nombre o edita el existente.',
        errores: [{ campo: 'nombre', mensaje: 'Ya tienes un establecimiento con este nombre.' }]
      });
    }

    const establishment = await Establishment.create({
      ...data,
      propietarioId,
      activo: true,
      // The business status is set now, so this is also the first "pulso" update
      ultimaActualizacionPulso: new Date()
    });

    // Criterion 15: confirm that the establishment was created successfully
    return res.status(201).json({
      mensaje: 'Establecimiento registrado correctamente',
      establecimiento: establishment
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        mensaje: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.',
        errores: Object.values(error.errors).map((e) => ({
          campo: e.path,
          mensaje: e.message
        }))
      });
    }

    // Mongo explains why a document failed the collection validator in errInfo
    console.error('Error registering the establishment:', error.message);
    if (error.errInfo) {
      console.error(JSON.stringify(error.errInfo, null, 2));
    }

    return res.status(500).json({
      mensaje: 'No se pudo registrar el establecimiento. Inténtalo de nuevo más tarde.'
    });
  }
};

module.exports = { createEstablishment };
