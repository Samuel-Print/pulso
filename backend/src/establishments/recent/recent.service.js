const Establishment = require('../establishment.model');

// Solo salen los campos que la landing necesita: propietarioId, correo, nit y teléfono no se piden.
const CAMPOS_RECIENTES =
  'nombre descripcion categoriaId barrioSector estadoNegocio ' +
  'ultimaActualizacionPulso fechaActualizacion fechaCreacion';

// Cuántos negocios muestra la sección "Esto está pasando hoy" de la landing.
const LIMITE_POR_DEFECTO = 4;
const LIMITE_MAXIMO = 12;

// Formato público de un establecimiento reciente (nunca se envían datos privados).
const aFormatoReciente = (e) => ({
  id: String(e._id),
  nombre: e.nombre,
  descripcion: e.descripcion,
  categoria: e.categoriaId && typeof e.categoriaId === 'object' ? e.categoriaId.nombre : null,
  barrioSector: e.barrioSector,
  estadoNegocio: e.estadoNegocio,
  actualizadaEn: e.ultimaActualizacionPulso ?? e.fechaActualizacion ?? e.fechaCreacion ?? null
});

// Los últimos establecimientos creados que están habilitados (activo: true).
// Orden: fecha de creación descendente; _id desempata (un ObjectId también crece con el tiempo).
const getRecentEstablishments = async (limit = LIMITE_POR_DEFECTO) => {
  const lista = await Establishment.find({ activo: true })
    .sort({ fechaCreacion: -1, _id: -1 })
    .limit(limit)
    .select(CAMPOS_RECIENTES)
    .populate('categoriaId', 'nombre')
    .lean();

  return lista.map(aFormatoReciente);
};

module.exports = { getRecentEstablishments, aFormatoReciente, LIMITE_POR_DEFECTO, LIMITE_MAXIMO };
