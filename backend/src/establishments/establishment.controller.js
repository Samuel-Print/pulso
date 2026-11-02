const mongoose = require('mongoose');
const Establishment = require('./establishment.model');
const Category = require('./category.model');
const { validateEstablishmentRegistration, validateSalesChannels, validateEstablishmentUpdate } = require('./establishment.validator');
const { geocodificar } = require('./geocoding.service');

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

    // CLI-06: if the seller did not send a location, try to get it from the address.
    // If the geocoder finds nothing (or is down) the establishment is still registered,
    // it just will not appear on the map.
    if (!data.ubicacion) {
      const punto = await geocodificar(data);
      if (punto) data.ubicacion = { type: 'Point', coordinates: [punto.lng, punto.lat] };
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


// HU-17 / ADM-17 / VEN-18: link or update sales channels for an existing establishment.
// PUT /api/establishments/propios/:id/canales-venta
// Only the owner of the establishment can change its channels.
const vincularCanalesVenta = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ mensaje: 'El identificador del establecimiento no es válido.' });
    }

    const propietarioId = getUserId(req.user);
    if (!propietarioId) {
      return res.status(401).json({
        mensaje: 'No se pudo identificar al usuario. Inicia sesión de nuevo.'
      });
    }

    const { errors, data } = validateSalesChannels(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        mensaje: 'No se pudieron vincular los canales. Revisa la información ingresada.',
        errores: errors
      });
    }

    // Sellers can modify only their own establishment; administrators can manage any establishment.
    const filtroEstablecimiento = { _id: id };
    if (String(req.user?.rol ?? '').trim().toLowerCase() !== 'administrador') {
      filtroEstablecimiento.propietarioId = propietarioId;
    }

    const establecimiento = await Establishment.findOneAndUpdate(
      filtroEstablecimiento,
      { $set: { canalesVenta: data.canalesVenta } },
      { returnDocument: 'after', runValidators: true }
    );

    if (!establecimiento) {
      return res.status(404).json({
        mensaje: 'Establecimiento no encontrado o no tienes permiso para modificarlo.'
      });
    }

    return res.status(200).json({
      mensaje: 'Los canales de venta se vincularon correctamente.',
      establecimiento
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        mensaje: 'No se pudieron vincular los canales. Revisa la información ingresada.',
        errores: Object.values(error.errors).map((e) => ({
          campo: e.path,
          mensaje: e.message
        }))
      });
    }

    console.error('Error linking establishment sales channels:', error.message);
    return res.status(500).json({
      mensaje: 'Ocurrió un error al vincular los canales de venta. No se guardaron los cambios.'
    });
  }
};


// ADM-18 (Seller and Admin): list the establishments owned by the logged-in user.
// GET /api/establishments/propios
const listarEstablecimientosPropios = async (req, res) => {
  const establecimientos = await Establishment.find({ propietarioId: req.user.id })
    .select('nombre categoriaId zona estadoAtencion estadoNegocio activo')
    .populate('categoriaId', 'nombre')
    .sort({ nombre: 1 })
    .lean();

  if (establecimientos.length === 0) {
    return res.status(200).json({
      mensaje: 'Aún no tienes establecimientos registrados',
      establecimientos: []
    });
  }

  res.status(200).json({ establecimientos });
};

// View one establishment owned by the logged-in user (Seller and Admin).
// GET /api/establishments/propios/:id
const verEstablecimientoPropio = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ mensaje: 'El identificador no es válido' });
  }

  // Filters by _id and propietarioId: someone else's establishment answers
  // exactly like one that does not exist
  const establecimiento = await Establishment.findOne({
    _id: id,
    propietarioId: req.user.id
  })
    .populate('categoriaId', 'nombre')
    .lean();

  if (!establecimiento) {
    return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
  }

  res.status(200).json({ establecimiento });
};

// ADM-14 and VEN-15 (Admin and Seller): edit an establishment owned by the logged-in user.
// PATCH or PUT /api/establishments/propios/:id
// Partial update: only the fields present in the body change. Someone else's establishment answers
// 404, exactly like one that does not exist.
const updateEstablishment = async (req, res) => {
  try {
    const { id } = req.params;
    const propietarioId = getUserId(req.user);

    if (!propietarioId) {
      return res.status(401).json({
        mensaje: 'No se pudo identificar al usuario. Inicia sesión de nuevo.'
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ mensaje: 'El identificador no es válido' });
    }

    const establishment = await Establishment.findOne({ _id: id, propietarioId });
    if (!establishment) {
      return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
    }

    const current = establishment.toObject();
    const { errors, data, sent } = validateEstablishmentUpdate(req.body, current);
    if (errors.length > 0) {
      return res.status(400).json({
        mensaje: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.',
        errores: errors
      });
    }

    // A new category must exist and be active
    if (data.categoriaId && data.categoriaId !== String(current.categoriaId)) {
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
    }

    // Same owner cannot have two establishments with the same name (ignoring case and accents)
    if (data.nombre) {
      const isDuplicate = await Establishment.exists({
        propietarioId,
        nombre: data.nombre,
        _id: { $ne: id }
      }).collation({ locale: 'es', strength: 1 });
      if (isDuplicate) {
        return res.status(409).json({
          mensaje: 'Ya tienes un establecimiento registrado con ese nombre. Usa otro nombre.',
          errores: [{ campo: 'nombre', mensaje: 'Ya tienes un establecimiento con este nombre.' }]
        });
      }
    }

    // Sending a channel type without a link keeps the link and state it already had,
    // so editing the list of channels never unlinks a platform
    if (data.canalesVenta) {
      const previous = new Map((current.canalesVenta ?? []).map((channel) => [channel.tipo, channel]));
      data.canalesVenta = data.canalesVenta.map((channel) => {
        const old = previous.get(channel.tipo);
        return old && !channel.enlace ? { ...channel, enlace: old.enlace ?? '', activo: old.activo ?? true } : channel;
      });
    }

    establishment.set(data);

    // A new business status is a new "pulso"
    if (data.estadoNegocio && data.estadoNegocio !== current.estadoNegocio) {
      establishment.ultimaActualizacionPulso = new Date();
    }

    // The map position depends on the address: it is looked up again when the address changes,
    // and removed if it cannot be found, so the map never shows an outdated place
    const addressChanged =
      (data.direccion && data.direccion !== current.direccion) ||
      (data.barrioSector && data.barrioSector !== current.barrioSector);
    if (addressChanged) {
      const point = await geocodificar({
        direccion: establishment.direccion,
        barrioSector: establishment.barrioSector
      });
      establishment.ubicacion = point
        ? { type: 'Point', coordinates: [point.lng, point.lat] }
        : undefined;
    }

    await establishment.save();

    return res.status(200).json({
      mensaje: 'Establecimiento actualizado correctamente',
      camposActualizados: sent,
      establecimiento: establishment
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        mensaje: 'Hay campos con errores. Corrígelos e inténtalo de nuevo.',
        errores: Object.values(error.errors).map((e) => ({ campo: e.path, mensaje: e.message }))
      });
    }

    console.error('Error updating the establishment:', error.message);
    if (error.errInfo) {
      console.error(JSON.stringify(error.errInfo, null, 2));
    }

    return res.status(500).json({
      mensaje: 'No se pudo actualizar el establecimiento. Inténtalo de nuevo más tarde.'
    });
  }
};

module.exports = {
  createEstablishment,
  listarEstablecimientosPropios,
  verEstablecimientoPropio,
  vincularCanalesVenta,
  updateEstablishment
};
