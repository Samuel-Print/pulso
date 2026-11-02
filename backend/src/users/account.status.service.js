// MongoDB user model
const User = require('./user.model');

// MongoDB IDs are 24 hexadecimal characters
const ES_OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// Create an error with the status the controller should return
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Change a user's account status without deleting the account.
// activo = false disables it; activo = true enables it.
const cambiarEstadoCuenta = async ({ idCuenta, activo, idSolicitante }) => {
  if (!ES_OBJECT_ID.test(String(idCuenta))) {
    throw createError(400, 'El identificador de la cuenta no es válido');
  }

  // An administrator cannot disable their own account
  if (!activo && String(idSolicitante) === String(idCuenta)) {
    throw createError(403, 'No puedes deshabilitar tu propia cuenta');
  }

  // Update only when the account is in the opposite state.
  // This keeps repeated requests from changing anything.
  const cuenta = await User.findOneAndUpdate(
    { _id: idCuenta, activo: !activo },
    { $set: { activo } },
    { new: true }
  )
    .select('nombreCompleto correo rol activo')
    .lean();

  if (cuenta) {
    return {
      id: cuenta._id,
      nombreCompleto: cuenta.nombreCompleto,
      correo: cuenta.correo,
      rol: cuenta.rol,
      activo: cuenta.activo
    };
  }

  // Nothing changed: the account is missing or already has this status
  const existe = await User.exists({ _id: idCuenta });
  if (!existe) {
    throw createError(404, 'Cuenta no encontrada');
  }

  throw createError(
    409,
    activo ? 'La cuenta ya se encuentra habilitada' : 'La cuenta ya se encuentra deshabilitada'
  );
};

module.exports = { cambiarEstadoCuenta };