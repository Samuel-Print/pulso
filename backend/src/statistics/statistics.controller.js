const { getEstablishmentStatistics } = require('./statistics.service');
const { getReactivationData } = require('./reactivation.service');

// GET /api/statistics/establishments
const getEstablishments = async (req, res) => {
  try {
    const estadisticas = await getEstablishmentStatistics();

    return res.status(200).json({
      mensaje: estadisticas.resumen.registrados > 0
        ? 'Estadísticas obtenidas correctamente'
        : 'Aún no hay negocios registrados para mostrar estadísticas',
      ...estadisticas
    });
  } catch (error) {
    console.error('Error al obtener las estadísticas de establecimientos:', error);
    return res.status(500).json({
      mensaje: 'No se pudieron obtener las estadísticas. Inténtalo de nuevo.'
    });
  }
};

// GET /api/statistics/reactivation
// Starting point of the reopening model: businesses per neighborhood and per group.
const getReactivation = async (req, res) => {
  try {
    const reactivacion = await getReactivationData();

    return res.status(200).json({
      mensaje: reactivacion.totales.registrados > 0
        ? 'Datos de reactivación obtenidos correctamente'
        : 'Aún no hay negocios registrados para proyectar la reactivación',
      ...reactivacion
    });
  } catch (error) {
    console.error('Error al obtener los datos de reactivación:', error);
    return res.status(500).json({
      mensaje: 'No se pudieron obtener los datos de reactivación. Inténtalo de nuevo.'
    });
  }
};

module.exports = { getEstablishments, getReactivation };
