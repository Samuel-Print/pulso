// The service updates the database; the controller handles the request and response
const { listarCuentas, cambiarEstadoCuenta } = require('./account.status.service');

// NEW: GET /api/users -> one page of accounts.
// req.query carries q, estado, page and limit; the answer is { cuentas, total, counts }.
// The id of the administrator comes from the token, so their own account is left out
const listar = async (req, res) => {
  try {
    const resultado = await listarCuentas({ ...req.query, idSolicitante: req.user.id });
    return res.status(200).json(resultado);
  } catch (error) {
    // Log unexpected errors without exposing details to the client
    console.error('Error al listar las cuentas:', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

// Build a controller for either enabling or disabling an account
const crearControlador = (activo) => async (req, res) => {
  try {
    const usuario = await cambiarEstadoCuenta({
      idCuenta: req.params.id,
      activo,
      idSolicitante: req.user.id
    });

    // Confirmation message
    return res.status(200).json({
      mensaje: activo
        ? 'Cuenta habilitada correctamente'
        : 'Cuenta deshabilitada correctamente',
      usuario
    });
  } catch (error) {
    // Expected errors include their HTTP status
    if (error.status) {
      return res.status(error.status).json({ mensaje: error.message });
    }

    // Log unexpected errors without exposing details to the client
    console.error('Error al cambiar el estado de la cuenta:', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
};

module.exports = {
  listar,
  deshabilitarCuenta: crearControlador(false), // Disable
  habilitarCuenta: crearControlador(true) // Enable
};