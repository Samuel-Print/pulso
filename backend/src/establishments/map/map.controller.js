const { getMapEstablishments, getMapEstablishmentById } = require('./map.service');

// Return only the enabled establishments with a valid location.
const getMap = async (req, res) => {
  try {
    const establecimientos = await getMapEstablishments();

    return res.status(200).json({
      // informative message if there’s nothing to show
      mensaje: establecimientos.length > 0
        ? 'Establecimientos encontrados'
        : 'No hay establecimientos disponibles para mostrar en el mapa',
      total: establecimientos.length,
      establecimientos
    });
  } catch (error) {
    console.error('Error en el mapa de establecimientos:', error);
    return res.status(500).json({
      mensaje: 'No se pudo obtener el mapa de establecimientos'
    });
  }
};

// location of a selected establishment on the map.
const getMapDetail = async (req, res) => {
  try {
    const establecimiento = await getMapEstablishmentById(req.params.id);

    if (!establecimiento) {
      return res.status(404).json({
        mensaje: 'Establecimiento no encontrado o sin ubicación disponible en el mapa'
      });
    }

    return res.status(200).json({ establecimiento });
  } catch (error) {
    console.error('Error al obtener la ubicación del establecimiento:', error);
    return res.status(500).json({
      mensaje: 'No se pudo obtener la ubicación del establecimiento'
    });
  }
};

module.exports = { getMap, getMapDetail };