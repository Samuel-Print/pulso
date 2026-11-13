const { getRecentEstablishments, LIMITE_POR_DEFECTO, LIMITE_MAXIMO } = require('./recent.service');

// GET /api/establishments/recientes?limit=4
// Público: la landing la ve cualquier persona, sin iniciar sesión.
const getRecientes = async (req, res) => {
  try {
    const pedido = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(pedido) && pedido > 0
      ? Math.min(pedido, LIMITE_MAXIMO)
      : LIMITE_POR_DEFECTO;

    const establecimientos = await getRecentEstablishments(limit);

    return res.status(200).json({
      mensaje: establecimientos.length > 0
        ? 'Establecimientos recientes encontrados'
        : 'Aún no hay establecimientos registrados',
      total: establecimientos.length,
      establecimientos
    });
  } catch (error) {
    console.error('Error al listar los establecimientos recientes:', error);
    return res.status(500).json({
      mensaje: 'No se pudieron obtener los establecimientos recientes'
    });
  }
};

module.exports = { getRecientes };
