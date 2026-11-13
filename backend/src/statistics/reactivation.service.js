const Establishment = require('../establishments/establishment.model');

// Neighborhoods returned one by one; the rest is added up in a single group.
const TOP_NEIGHBORHOODS = 6;

const OTHER_NEIGHBORHOODS_LABEL = 'Otros barrios';

// Every business status belongs to one of the three groups of the reopening model:
// closed (can still reopen), in recovery (helps its neighbors reopen) and active.
const GROUP_BY_STATUS = Object.freeze({
  cerrado_temporalmente: 'cerrados',
  en_recuperacion: 'enRecuperacion',
  normal: 'activos',
  parcial: 'activos',
  solo_domicilios: 'activos'
});

// One row per (neighborhood, status) pair, counting only enabled establishments.
// The neighborhood is free text, so it is trimmed and compared in lowercase to merge
// spellings such as "Centro" and "centro ". $min picks the same display name on every run.
const readRows = () =>
  Establishment.aggregate([
    { $match: { activo: true } },
    {
      $group: {
        _id: {
          barrio: { $toLower: { $trim: { input: '$barrioSector' } } },
          estado: '$estadoNegocio'
        },
        nombre: { $min: { $trim: { input: '$barrioSector' } } },
        total: { $sum: 1 }
      }
    }
  ]);

const sizeOf = ({ cerrados, enRecuperacion, activos }) => cerrados + enRecuperacion + activos;

// Turns the raw rows into the neighborhoods the reopening model starts from.
// It is a pure function (no database access) so it can be tested on its own.
const buildReactivation = (rows = [], now = new Date()) => {
  const byNeighborhood = new Map();

  for (const { _id, nombre, total } of rows) {
    const group = GROUP_BY_STATUS[_id?.estado];
    if (!group || !_id.barrio) continue;

    const entry = byNeighborhood.get(_id.barrio) ?? { nombre, cerrados: 0, enRecuperacion: 0, activos: 0 };
    entry[group] += total;
    byNeighborhood.set(_id.barrio, entry);
  }

  const ranking = [...byNeighborhood.values()].sort(
    (a, b) => sizeOf(b) - sizeOf(a) || a.nombre.localeCompare(b.nombre, 'es')
  );

  const barrios = ranking.slice(0, TOP_NEIGHBORHOODS);
  const rest = ranking.slice(TOP_NEIGHBORHOODS);
  if (rest.length > 0) {
    barrios.push({
      nombre: OTHER_NEIGHBORHOODS_LABEL,
      cerrados: rest.reduce((sum, item) => sum + item.cerrados, 0),
      enRecuperacion: rest.reduce((sum, item) => sum + item.enRecuperacion, 0),
      activos: rest.reduce((sum, item) => sum + item.activos, 0),
      agrupado: true
    });
  }

  const totales = ranking.reduce(
    (sum, item) => ({
      cerrados: sum.cerrados + item.cerrados,
      enRecuperacion: sum.enRecuperacion + item.enRecuperacion,
      activos: sum.activos + item.activos
    }),
    { cerrados: 0, enRecuperacion: 0, activos: 0 }
  );

  return {
    barrios,
    totales: { ...totales, registrados: sizeOf(totales) },
    generadoEn: now.toISOString()
  };
};

const getReactivationData = async () => buildReactivation(await readRows());

module.exports = {
  TOP_NEIGHBORHOODS,
  OTHER_NEIGHBORHOODS_LABEL,
  buildReactivation,
  getReactivationData
};
