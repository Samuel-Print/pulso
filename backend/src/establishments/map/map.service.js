const establishments = require('./map.mock'); // con Mongo: require del modelo

// solo ubicaciones reales y dentro de rango
const tieneUbicacionValida = (establecimiento) => {
  const { lat, lng } = establecimiento.ubicacion || {};

  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 && // la latitud debe estar entre -90 y 90
    lng >= -180 && lng <= 180 && // la longitud debe estar entre -180 y 180
    !(lat === 0 && lng === 0) // (0,0) suele ser un error de captura
  );
};

// Da al frontend solo lo necesario para el marcador y el popup
const aFormatoMapa = (e) => ({
  id: e.id,
  nombre: e.nombre,
  categoria: e.categoria,
  direccion: e.direccion,
  telefono: e.telefono,
  lat: e.ubicacion.lat,
  lng: e.ubicacion.lng,
  actualizadaEn: e.ubicacion.actualizadaEn,
  modalidadesCompra: e.modalidadesCompra,
  enlaces: e.enlaces,
  horarios: e.horarios
});

// obtiene los establecimientos que se muestran en el mapa.
const getMapEstablishments = async () => {
  
  const lista = establishments;

  return lista
    .filter((e) => e.habilitado)          
    .filter(tieneUbicacionValida)        
    .map(aFormatoMapa);
};

// ubicación de un establecimiento seleccionado
const getMapEstablishmentById = async (id) => {
  const lista = establishments; 

  const encontrado = lista.find(
    (e) => e.id === id && e.habilitado && tieneUbicacionValida(e)
  );

  return encontrado ? aFormatoMapa(encontrado) : null;
};

module.exports = {
  getMapEstablishments,
  tieneUbicacionValida,
  getMapEstablishmentById
};