// Modelo de establecimientos de MongoDB
const Establishment = require('./establishment.model');

// Un id de MongoDB tiene exactamente 24 caracteres hexadecimales
const ES_OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Crea un error con el código HTTP que el controlador debe devolver
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Deshabilitar (activo = false) y habilitar (activo = true) un establecimiento,
// para vendedor y administrador. Nunca se borra: solo cambia el campo "activo".
//   - Deshabilitar: cada usuario solo puede deshabilitar los suyos.
//   - Habilitar:    el vendedor solo habilita los suyos; el administrador puede
//                   habilitar cualquiera, sin importar quién sea el propietario.
const cambiarEstadoEstablecimiento = async ({ idEstablecimiento, activo, usuario }) => {
  if (!ES_OBJECT_ID.test(String(idEstablecimiento))) {
    throw createError(400, 'El identificador del establecimiento no es válido');
  }

  const esAdmin = String(usuario.rol ?? '').trim().toLowerCase() === 'administrador';

  // Quién puede tocar este establecimiento: por defecto, solo su propietario.
  const filtroAcceso = { _id: idEstablecimiento };
  if (!(activo && esAdmin)) {
    filtroAcceso.propietarioId = usuario.id;
  }

  // Un solo paso: cambia el estado únicamente si está en el estado contrario al pedido.
  // Así no se puede habilitar uno ya habilitado ni deshabilitar uno ya deshabilitado,
  // y si algo falla el estado anterior se conserva.
  const establecimiento = await Establishment.findOneAndUpdate(
    { ...filtroAcceso, activo: !activo },
    { $set: { activo } },
    { new: true }
  )
    .select('nombre estadoAtencion estadoNegocio activo')
    .lean();

  if (establecimiento) {
    return {
      id: establecimiento._id,
      nombre: establecimiento.nombre,
      estadoAtencion: establecimiento.estadoAtencion,
      estadoNegocio: establecimiento.estadoNegocio,
      activo: establecimiento.activo
    };
  }

  // No se cambió nada: o no existe / no es suyo, o ya estaba en ese estado
  const existe = await Establishment.exists(filtroAcceso);
  if (!existe) {
    // Uno ajeno responde igual que uno inexistente
    throw createError(404, 'Establecimiento no encontrado');
  }

  throw createError(
    409,
    activo
      ? 'El establecimiento ya se encuentra habilitado'
      : 'El establecimiento ya se encuentra deshabilitado'
  );
};

module.exports = { cambiarEstadoEstablecimiento };