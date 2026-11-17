const Establishment = require('../establishment.model');
const Category = require('../category.model');
const { crearRegexBusqueda, aFormatoBusqueda } = require('./search.utils');

// Same public fields as the map service: ownerId, email and NIT are never requested
const CAMPOS_BUSQUEDA =
  'nombre descripcion categoriaId direccion barrioSector zona telefono horario ' +
  'estadoAtencion estadoNegocio mensajePulso ubicacion redesSociales canalesVenta ' +
  'ultimaActualizacionPulso fechaActualizacion';

const MAX_RESULTADOS = 50;

// Criteria 2, 3 and 4: search by name and by related information (description, neighborhood,
// address and category name). activo: true -> disabled establishments are never returned.
const searchEstablishments = async (termino) => {
  const regex = crearRegexBusqueda(termino);

  // The category is a reference, so first we look for the categories whose name matches
  const categorias = await Category.find({ nombre: regex, activa: true }).select('_id').lean();

  const lista = await Establishment.find({
    activo: true,
    $or: [
      { nombre: regex },
      { descripcion: regex },
      { barrioSector: regex },
      { direccion: regex },
      { categoriaId: { $in: categorias.map((c) => c._id) } }
    ]
  })
    .select(CAMPOS_BUSQUEDA)
    .populate('categoriaId', 'nombre')
    .sort({ nombre: 1 })
    .limit(MAX_RESULTADOS)
    .lean();

  return lista.map(aFormatoBusqueda);
};

module.exports = { searchEstablishments };