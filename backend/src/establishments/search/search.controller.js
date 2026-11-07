const { searchEstablishments } = require('./search.service');

const MIN_CARACTERES = 2;
const MAX_CARACTERES = 60;

// GET /api/establishments/search?q=texto
const buscar = async (req, res) => {
  try {
    // A repeated ?q=a&q=b arrives as an array: only a single text is accepted
    const termino = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    // Criterion 1: there must be a search term
    if (termino.length < MIN_CARACTERES) {
      return res.status(400).json({
        mensaje: `Escribe al menos ${MIN_CARACTERES} caracteres para buscar un establecimiento.`
      });
    }
    if (termino.length > MAX_CARACTERES) {
      return res.status(400).json({
        mensaje: `El texto de búsqueda no puede superar los ${MAX_CARACTERES} caracteres.`
      });
    }

    const establecimientos = await searchEstablishments(termino);

    // Criterion 6: informative message when nothing matches (still a 200, it is not an error)
    return res.status(200).json({
      mensaje:
        establecimientos.length > 0
          ? 'Establecimientos encontrados'
          : 'No se encontraron establecimientos que coincidan con tu búsqueda.',
      termino,
      total: establecimientos.length,
      establecimientos
    });
  } catch (error) {
    console.error('Error searching establishments:', error.message);
    return res.status(500).json({
      mensaje: 'No se pudo realizar la búsqueda. Inténtalo de nuevo más tarde.'
    });
  }
};

module.exports = { buscar };