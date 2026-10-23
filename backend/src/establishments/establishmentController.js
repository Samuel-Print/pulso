const mongoose = require('mongoose');
const Establecimiento = require('./establishmentModel');
require('./categoryModel');

// Listar establecimientos propios (vendedor y administrador)
const listarEstablecimientosPropios = async (req, res) => {
  const establecimientos = await Establecimiento.find({ propietarioId: req.user.id })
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

// Visualizar un establecimiento propio (vendedor y administrador)
const verEstablecimientoPropio = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ mensaje: 'El identificador no es válido' });
  }

  // Filtra por _id y propietarioId: uno ajeno responde igual que uno inexistente
  const establecimiento = await Establecimiento.findOne({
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

module.exports = { listarEstablecimientosPropios, verEstablecimientoPropio };