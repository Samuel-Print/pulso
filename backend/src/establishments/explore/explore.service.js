const mongoose = require('mongoose');
const Establishment = require('../establishment.model');
// The owner is populated by reference: the model must be registered in Mongoose
require('../../users/user.model');
const { buildFilterQuery } = require('../filter/filter.utils');
const { crearRegexBusqueda } = require('../search/search.utils');

// Only public information leaves the database: correo and nit are never requested.
// propietarioId is only used to read the owner's name, its id is never sent.
const CAMPOS_EXPLORAR =
  'nombre descripcion categoriaId propietarioId direccion barrioSector zona telefono horario ' +
  'estadoAtencion estadoNegocio redesSociales canalesVenta ' +
  'ultimaActualizacionPulso fechaActualizacion';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

// One row of the "Explorar negocios" list
const toExploreItem = (e) => ({
  id: String(e._id),
  nombre: e.nombre,
  propietario:
    e.propietarioId && typeof e.propietarioId === 'object' ? e.propietarioId.nombreCompleto ?? null : null,
  categoria:
    e.categoriaId && typeof e.categoriaId === 'object'
      ? { id: String(e.categoriaId._id), nombre: e.categoriaId.nombre }
      : null,
  descripcion: e.descripcion,
  direccion: e.direccion,
  barrioSector: e.barrioSector,
  zona: e.zona,
  telefono: e.telefono,
  horario: e.horario,
  estadoAtencion: e.estadoAtencion,
  estadoNegocio: e.estadoNegocio,
  actualizadaEn: e.ultimaActualizacionPulso ?? e.fechaActualizacion ?? null,
  canalesVenta: (e.canalesVenta || [])
    .filter((c) => c.activo !== false)
    .map((c) => ({ tipo: c.tipo, enlace: c.enlace })),
  redesSociales: (e.redesSociales || []).map((r) => ({ red: r.red, enlace: r.enlace }))
});

// Read-only list of every enabled establishment of the platform (not only the user's own).
// Filters are combined with AND; "nombre" is a case and accent insensitive search.
// Newest "pulso" first, which is the order shown in the design.
const exploreEstablishments = async ({ filters, nombre, page, limit }) => {
  const query = buildFilterQuery(filters, { onlyActive: true });
  if (nombre) query.nombre = crearRegexBusqueda(nombre);

  const [total, lista] = await Promise.all([
    Establishment.countDocuments(query),
    Establishment.find(query)
      .select(CAMPOS_EXPLORAR)
      .populate('categoriaId', 'nombre')
      .populate('propietarioId', 'nombreCompleto')
      .sort({ ultimaActualizacionPulso: -1, fechaActualizacion: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
  ]);

  return { total, establecimientos: lista.map(toExploreItem) };
};

// Detail of ONE enabled establishment of any owner (read only).
// Unlike the list, it also sends the contact email shown in the detail screen. NIT is still never sent.
const CAMPOS_DETALLE = `${CAMPOS_EXPLORAR} correo fechaCreacion`;

const getExploreEstablishment = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null; // avoids a 500 for a malformed id

  const e = await Establishment.findOne({ _id: id, activo: true })
    .select(CAMPOS_DETALLE)
    .populate('categoriaId', 'nombre')
    .populate('propietarioId', 'nombreCompleto')
    .lean();

  return e ? { ...toExploreItem(e), correo: e.correo, registradoEn: e.fechaCreacion ?? null } : null;
};

module.exports = { exploreEstablishments, getExploreEstablishment, DEFAULT_LIMIT, MAX_LIMIT };
