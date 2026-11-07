const { getEstablishmentStatistics } = require('./statistics.service');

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

module.exports = { getEstablishments };
