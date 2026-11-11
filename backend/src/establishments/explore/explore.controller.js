const { parseFilters } = require('../filter/filter.utils');
const { exploreEstablishments, getExploreEstablishment, DEFAULT_LIMIT, MAX_LIMIT } = require('./explore.service');

const MAX_NOMBRE = 60;

// A positive integer from the query string, or the fallback when it is missing or broken
const toPositiveInt = (raw, fallback) => {
  const n = Number.parseInt(typeof raw === 'string' ? raw : '', 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

// GET /api/establishments/explorar?q=&categoria=&zona=&estadoAtencion=&estadoNegocio=&page=&limit=
// Read only: a seller or administrator browses the businesses of the platform.
const explorarEstablecimientos = async (req, res) => {
  try {
    const { errors, filters } = parseFilters(req.query);
    if (errors.length > 0) {
      return res.status(400).json({
        mensaje: 'Los filtros seleccionados no son válidos. Corrígelos e inténtalo de nuevo.',
        errores: errors
      });
    }

    // A repeated ?q=a&q=b arrives as an array: only a single text is accepted
    const nombre = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (nombre.length > MAX_NOMBRE) {
      return res.status(400).json({
        mensaje: `El texto de búsqueda no puede superar los ${MAX_NOMBRE} caracteres.`
      });
    }

    const page = toPositiveInt(req.query.page, 1);
    const limit = Math.min(toPositiveInt(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);

    const { total, establecimientos } = await exploreEstablishments({ filters, nombre, page, limit });

    return res.status(200).json({
      mensaje: establecimientos.length > 0 ? 'Negocios encontrados' : 'No se encontraron negocios',
      total,
      page,
      limit,
      establecimientos
    });
  } catch (error) {
    console.error('Error exploring establishments:', error.message);
    return res.status(500).json({
      mensaje: 'No se pudieron consultar los negocios. Inténtalo de nuevo más tarde.'
    });
  }
};

// GET /api/establishments/explorar/:id
// Read only: the detail of a business of another person (or of the user's own).
const verNegocioExplorar = async (req, res) => {
  try {
    const establecimiento = await getExploreEstablishment(req.params.id);

    if (!establecimiento) {
      return res.status(404).json({ mensaje: 'No encontramos este negocio o ya no está disponible.' });
    }

    return res.status(200).json({ establecimiento });
  } catch (error) {
    console.error('Error reading an explored establishment:', error.message);
    return res.status(500).json({
      mensaje: 'No se pudo consultar el negocio. Inténtalo de nuevo más tarde.'
    });
  }
};

module.exports = { explorarEstablecimientos, verNegocioExplorar };
