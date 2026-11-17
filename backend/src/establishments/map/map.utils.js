// Pure map functions, so you can test them easily.

// Criteria 6 and 7: a marker is only drawn if the location is real and in range.
// MongoDB stores GeoJSON as [longitude, latitude].
const tieneUbicacionValida = (establecimiento) => {
  const ubicacion = establecimiento?.ubicacion;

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
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180 &&
    !(lat === 0 && lng === 0) // (0, 0) is usually a data entry error
  );
};

// Criterion 4: basic information for the marker. Only public info is sent:
// never ownerId, email, or NIT.
const aFormatoMapa = (e) => {
  const [lng, lat] = e.ubicacion.coordinates;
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

module.exports = { tieneUbicacionValida, aFormatoMapa };