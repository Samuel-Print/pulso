// The service updates the database; the controller handles the request and response
const { cambiarEstadoCuenta } = require('./account.status.service');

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
  deshabilitarCuenta: crearControlador(false), // Disable
  habilitarCuenta: crearControlador(true) // Enable
};