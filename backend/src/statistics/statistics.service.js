const Establishment = require('../establishments/establishment.model');
const { BUSINESS_STATUSES } = require('../establishments/establishment.constants');

// Statuses that count as an "active" business: it is open in some way for customers.
const ACTIVE_STATUSES = Object.freeze(['normal', 'parcial', 'solo_domicilios']);

// Categories drawn one by one in the ranking; the rest is added up in a single "Otras" row.
const TOP_CATEGORIES = 5;

const OTHER_CATEGORIES_LABEL = 'Otras';
const UNKNOWN_CATEGORY_LABEL = 'Sin categoría';

// Reads the three groups of raw numbers from MongoDB in one round trip ($facet).
// Only enabled establishments (activo: true) are counted, so every figure on the screen
// describes the same set of businesses and the status breakdown always adds up to the total.
const readRawStatistics = async () => {
  const [raw] = await Establishment.aggregate([
    { $match: { activo: true } },
    {
      $facet: {
        // One row per business status: [{ _id: 'normal', total: 52 }, ...]
        porEstado: [{ $group: { _id: '$estadoNegocio', total: { $sum: 1 } } }],

        // A business receives deliveries when it is "solo_domicilios" or has the
        // delivery sales channel switched on.
        conDomicilios: [
          {
            $match: {
              $or: [
                { estadoNegocio: 'solo_domicilios' },
                { canalesVenta: { $elemMatch: { tipo: 'domicilios', activo: true } } }
              ]
            }
          },
          { $count: 'total' }
        ],

        // Businesses per category, biggest first. The id is the tie-breaker so the order
        // is the same on every request.
        categorias: [
          { $group: { _id: '$categoriaId', total: { $sum: 1 } } },
          { $sort: { total: -1, _id: 1 } },
          {
            $lookup: {
              from: 'categorias',
              localField: '_id',
              foreignField: '_id',
              as: 'categoria'
            }
          },
          {
            $project: {
              _id: 0,
              total: 1,
              nombre: { $arrayElemAt: ['$categoria.nombre', 0] }
            }
          }
        ]
      }
    }
  ]);

  return raw ?? { porEstado: [], conDomicilios: [], categorias: [] };
};

// Turns the raw numbers into the response of the statistics screen.
// It is a pure function (no database access) so it can be tested on its own.
const buildStatistics = ({ porEstado = [], conDomicilios = [], categorias = [] }, now = new Date()) => {
  // Every known status starts at 0 so the response always carries all of them.
  const estados = Object.fromEntries(BUSINESS_STATUSES.map((status) => [status, 0]));
  for (const { _id, total } of porEstado) {
    if (_id in estados) estados[_id] += total;
  }

  const registrados = Object.values(estados).reduce((sum, total) => sum + total, 0);
  const activos = ACTIVE_STATUSES.reduce((sum, status) => sum + estados[status], 0);

  // Same category name can come from two ids (e.g. a duplicated category): merge them.
  const byName = new Map();
  for (const { nombre, total } of categorias) {
    const name = nombre || UNKNOWN_CATEGORY_LABEL;
    byName.set(name, (byName.get(name) ?? 0) + total);
  }
  const ranking = [...byName.entries()]
    .map(([nombre, total]) => ({ nombre, total }))
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es'));

  const top = ranking.slice(0, TOP_CATEGORIES);
  const restTotal = ranking.slice(TOP_CATEGORIES).reduce((sum, item) => sum + item.total, 0);
  const categoriasMasRegistradas =
    restTotal > 0 ? [...top, { nombre: OTHER_CATEGORIES_LABEL, total: restTotal, agrupada: true }] : top;

  return {
    resumen: {
      registrados,
      activos,
      cerrados: estados.cerrado_temporalmente,
      conDomicilios: conDomicilios[0]?.total ?? 0
    },
    porEstado: estados,
    categoriasMasRegistradas,
    generadoEn: now.toISOString()
  };
};

const getEstablishmentStatistics = async () => buildStatistics(await readRawStatistics());

module.exports = {
  ACTIVE_STATUSES,
  TOP_CATEGORIES,
  buildStatistics,
  getEstablishmentStatistics
};
