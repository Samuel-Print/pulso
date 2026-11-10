const { parseFilters } = require('./filter.utils');
const { filterEstablishments } = require('./filter.service');

// GET /api/establishments/filtrar          (ADM-21 and VEN-22, requires login)
// GET /api/establishments/publico/filtrar  (CLI-04, public: the citizen has no account)
// Both answer the same way; the only difference is who can call them.
const filtrarEstablecimientos = async (req, res) => {
  try {
    const { errors, filters } = parseFilters(req.query);
    if (errors.length > 0) {
      return res.status(400).json({
        mensaje: 'Los filtros seleccionados no son válidos. Corrígelos e inténtalo de nuevo.',
        errores: errors
      });
    }

    const establecimientos = await filterEstablishments(filters);
    const hayFiltros = Object.keys(filters).length > 0;

    // Criterion 9: informative message when nothing matches
    let mensaje = 'Establecimientos encontrados';
    if (establecimientos.length === 0) {
      mensaje = hayFiltros
        ? 'No se encontraron establecimientos con los filtros seleccionados'
        : 'No hay establecimientos registrados';
    }

    return res.status(200).json({
      mensaje,
      total: establecimientos.length,
      filtrosAplicados: filters,
      establecimientos
    });
  } catch (error) {
    console.error('Error filtering establishments:', error.message);
    return res.status(500).json({
      mensaje: 'No se pudieron filtrar los establecimientos. Inténtalo de nuevo más tarde.'
    });
  }
};

module.exports = { filtrarEstablecimientos };