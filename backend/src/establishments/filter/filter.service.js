const Establishment = require('../establishment.model');
const { buildFilterQuery, toListItem } = require('./filter.utils');

// Only these fields leave the database: propietarioId, correo and nit are never requested.
const LIST_FIELDS =
  'nombre categoriaId barrioSector zona estadoAtencion estadoNegocio ' +
  'ultimaActualizacionPulso fechaActualizacion';

// ADM-21, VEN-22 and CLI-04: establishments that meet ALL the selected filters.
// Without filters it returns the general list (criterion 8: removing the filters shows everything again).
// activo: true -> disabled establishments do not appear as available.
const filterEstablishments = async (filters, { onlyActive = true } = {}) => {
  const list = await Establishment.find(buildFilterQuery(filters, { onlyActive }))
    .select(LIST_FIELDS)
    .populate('categoriaId', 'nombre')
    .sort({ nombre: 1 })
    .collation({ locale: 'es' }) // order that respects accents and ignores case
    .lean();

  return list.map(toListItem);
};

module.exports = { filterEstablishments };