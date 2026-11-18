const mongoose = require('mongoose');
const Establishment = require('../establishment.model');
const { tieneUbicacionValida, aFormatoMapa } = require('./map.utils');

// Solo estos campos salen de la base de datos: propietarioId, correo y nit no se piden.
const CAMPOS_MAPA =
  'nombre descripcion categoriaId direccion barrioSector zona telefono horario ' +
  'estadoAtencion estadoNegocio mensajePulso ubicacion redesSociales canalesVenta ' +
  'ultimaActualizacionPulso fechaActualizacion';

// RF-CLI-13 / CLI-06: establecimientos para el mapa.
// activo: true -> los deshabilitados no aparecen (criterio 9).
// ubicacion.type -> solo los que tienen ubicación registrada (criterio 1).
// El filtro final descarta coordenadas inválidas (criterio 6).
const getMapEstablishments = async () => {
  const lista = await Establishment.find({ activo: true, 'ubicacion.type': 'Point' })
    .select(CAMPOS_MAPA)
    .populate('categoriaId', 'nombre')
    .lean();

  return lista.filter(tieneUbicacionValida).map(aFormatoMapa);
};

// RF-CLI-14 / CLI-06: un establecimiento seleccionado en el mapa (mismas reglas).
const getMapEstablishmentById = async (id) => {
  if (!mongoose.isValidObjectId(id)) return null; // evita un error 500 por un id mal formado

  const establecimiento = await Establishment.findOne({ _id: id, activo: true })
    .select(CAMPOS_MAPA)
    .populate('categoriaId', 'nombre')
    .lean();

  return establecimiento && tieneUbicacionValida(establecimiento)
    ? aFormatoMapa(establecimiento)
    : null;
};

module.exports = { getMapEstablishments, getMapEstablishmentById };