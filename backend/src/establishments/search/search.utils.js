const { tieneUbicacionValida } = require('../map/map.utils');

// Letters that also match their accented version, so "cafe" finds "Café" (criterion 5 also needs upper/lower case ignored)
const CLASES_ACENTOS = {
  a: '[aáàäâAÁÀÄÂ]',
  e: '[eéèëêEÉÈËÊ]',
  i: '[iíìïîIÍÌÏÎ]',
  o: '[oóòöôOÓÒÖÔ]',
  u: '[uúùüûUÚÙÜÛ]',
  n: '[nñNÑ]'
};

// The text typed by the person is escaped first, so characters like ( or * never act as a regex
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Builds a case-insensitive and accent-insensitive regex from the search term
const crearRegexBusqueda = (termino) => {
  const sinAcentos = termino.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const patron = escaparRegex(sinAcentos).replace(/[aeioun]/gi, (letra) => CLASES_ACENTOS[letra.toLowerCase()]);
  return new RegExp(patron, 'i');
};

// Public information of one result. Never ownerId, email or NIT.
// lat and lng are null when the establishment has no valid location (it can still be found, it just has no pin)
const aFormatoBusqueda = (e) => {
  const [lng, lat] = tieneUbicacionValida(e) ? e.ubicacion.coordinates : [null, null];
  const categoria = e.categoriaId && typeof e.categoriaId === 'object' ? e.categoriaId.nombre : null;

  return {
    id: String(e._id),
    nombre: e.nombre,
    descripcion: e.descripcion,
    categoria: categoria ?? null,
    direccion: e.direccion,
    barrioSector: e.barrioSector,
    zona: e.zona,
    telefono: e.telefono,
    horario: e.horario,
    estadoAtencion: e.estadoAtencion,
    estadoNegocio: e.estadoNegocio,
    // Note written by the merchant in "Mi pulso" (empty when there is none)
    mensajePulso: e.mensajePulso ?? '',
    lat,
    lng,
    actualizadaEn: e.ultimaActualizacionPulso ?? e.fechaActualizacion ?? null,
    canalesVenta: (e.canalesVenta || [])
      .filter((c) => c.activo !== false)
      .map((c) => ({ tipo: c.tipo, enlace: c.enlace })),
    redesSociales: (e.redesSociales || []).map((r) => ({ red: r.red, enlace: r.enlace }))
  };
};

module.exports = { crearRegexBusqueda, aFormatoBusqueda };