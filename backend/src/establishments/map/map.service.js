const establishments = require('./map.mock'); // con Mongo: require del modelo

// Valida las coordenadas GeoJSON.
const tieneUbicacionValida = (establecimiento) => {
  const ubicacion = establecimiento.ubicacion;

  if (
    ubicacion?.type !== 'Point' ||
    !Array.isArray(ubicacion.coordinates) ||
    ubicacion.coordinates.length !== 2
  ) {
    return false;
  }

  const [lng, lat] = ubicacion.coordinates;

  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
};

// Prepara los datos para el mapa.
const aFormatoMapa = (e) => {
  const [lng, lat] = e.ubicacion.coordinates;

  return {
    id: e._id.toString(),
    nombre: e.nombre,
    descripcion: e.descripcion,
    categoriaId: e.categoriaId,
    direccion: e.direccion,
    barrioSector: e.barrioSector,
    zona: e.zona,
    telefono: e.telefono,
    lat,
    lng,
    actualizadaEn: e.ultimaActualizacionPulso,
    canalesVenta: e.canalesVenta || [],
    redesSociales: e.redesSociales || [],
    horario: e.horario,
    estadoAtencion: e.estadoAtencion,
    estadoNegocio: e.estadoNegocio
  };
};

// Obtiene los establecimientos activos con ubicación válida.
const getMapEstablishments = async () => {
  return establishments
    .filter((e) => e.activo)
    .filter(tieneUbicacionValida)
    .map(aFormatoMapa);
};

// Obtiene un establecimiento seleccionado.
const getMapEstablishmentById = async (id) => {
  const encontrado = establishments.find(
    (e) =>
      e._id === id &&
      e.activo &&
      tieneUbicacionValida(e)
  );

  return encontrado ? aFormatoMapa(encontrado) : null;
};

module.exports = {
  getMapEstablishments,
  tieneUbicacionValida,
  getMapEstablishmentById
};