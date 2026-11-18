// Read-only model over the "categorias" collection
const Category = require('./category.model');

// GET /api/establishments/categories
// Active categories to fill the category selector of the establishment form.
// The form sends the chosen id as "categoriaId", which createEstablishment checks against this same collection
const listCategories = async (req, res) => {
  try {
    const categorias = await Category.find({ activa: true })
      .select('nombre')
      .sort({ nombre: 1 })
      // Spanish collation: accents and capital letters do not change the order
      .collation({ locale: 'es', strength: 1 })
      .lean();

    return res.status(200).json({
      // The id travels as text, under both names, so the front can use either one
      categorias: categorias.map((categoria) => ({
        id: String(categoria._id),
        _id: String(categoria._id),
        nombre: categoria.nombre
      }))
    });
  } catch (error) {
    // Log unexpected errors without exposing details to the client
    console.error('Error al listar las categorías:', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

module.exports = { listCategories };