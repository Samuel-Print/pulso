// MongoDB models
const User = require('./user.model');
const Establishment = require('../establishments/establishment.model');

// MongoDB IDs are 24 hexadecimal characters
const ES_OBJECT_ID = /^[0-9a-fA-F]{24}$/;

// NEW: accounts per page when the request does not say, and the maximum allowed
const LIMITE_POR_DEFECTO = 10;
const LIMITE_MAXIMO = 50;

// NEW: escapes the special characters of a regular expression,
// so the text typed in the search box is always treated as plain text
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Create an error with the status the controller should return
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// NEW: list the accounts (enabled and disabled) for the administrator, one page at a time.
// It receives what the front sends in the query string:
//   q      = text to search in the name or the email
//   estado = 'todas' | 'activas' | 'deshabilitadas'
//   page   = page number (starts at 1)
//   limit  = accounts per page
// and, from the token, idSolicitante = the administrator who is asking: their own account
// is left out of the list, the total and the counters of the chips
// It never returns the hash or the document data. Search, filter and pagination run here
const listarCuentas = async ({ q, estado, page, limit, idSolicitante } = {}) => {
  // The query string is never trusted: the numbers are forced to valid values
  const paginaActual = Math.max(parseInt(page, 10) || 1, 1);
  const tamanoPagina = Math.min(Math.max(parseInt(limit, 10) || LIMITE_POR_DEFECTO, 1), LIMITE_MAXIMO);

  // NEW: the account of whoever is asking never appears in the list
  const sinSolicitante = ES_OBJECT_ID.test(String(idSolicitante)) ? { _id: { $ne: idSolicitante } } : {};

  const filtro = { ...sinSolicitante };

  // Filter by state
  if (estado === 'activas') filtro.activo = true;
  if (estado === 'deshabilitadas') filtro.activo = false;

  // Search by name or email, case-insensitive. Only plain text is accepted (a string)
  if (typeof q === 'string' && q.trim() !== '') {
    const busqueda = new RegExp(escaparRegex(q.trim()), 'i');
    filtro.$or = [{ nombreCompleto: busqueda }, { correo: busqueda }];
  }

  const [cuentas, total, totalTodas, totalActivas, conteo] = await Promise.all([
    User.find(filtro)
      .select('nombreCompleto correo rol activo')
      // _id as a tie-breaker keeps the order stable between pages
      .sort({ nombreCompleto: 1, _id: 1 })
      .skip((paginaActual - 1) * tamanoPagina)
      .limit(tamanoPagina)
      .lean(),
    // Accounts that match the search and the filter (all pages together)
    User.countDocuments(filtro),
    // NEW: numbers of the three chips. They count ALL accounts (except the requester's own),
    // not only the current page
    User.countDocuments(sinSolicitante),
    User.countDocuments({ ...sinSolicitante, activo: true }),
    // Number of establishments per owner, in a single query (disabled ones count too:
    // they are kept, never deleted)
    Establishment.aggregate([{ $group: { _id: '$propietarioId', total: { $sum: 1 } } }])
  ]);

  const negociosPorCuenta = new Map(conteo.map((item) => [String(item._id), item.total]));

  return {
    cuentas: cuentas.map((cuenta) => ({
      id: String(cuenta._id),
      nombreCompleto: cuenta.nombreCompleto,
      correo: cuenta.correo,
      rol: cuenta.rol,
      activo: cuenta.activo,
      negocios: negociosPorCuenta.get(String(cuenta._id)) ?? 0
    })),
    total,
    counts: {
      todas: totalTodas,
      activas: totalActivas,
      deshabilitadas: totalTodas - totalActivas
    }
  };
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

module.exports = { listarCuentas, cambiarEstadoCuenta };