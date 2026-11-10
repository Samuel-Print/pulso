// El service cambia el estado en la base de datos; el controller solo recibe y responde
const { cambiarEstadoEstablecimiento } = require('./establishment.status.service');

// Recibe el estado deseado y devuelve un controlador: se reutiliza para habilitar y deshabilitar
const crearControlador = (activo) => async (req, res) => {
  try {
    const establecimiento = await cambiarEstadoEstablecimiento({
      idEstablecimiento: req.params.id,
      activo,
      usuario: req.user
    });

    // Mensaje de confirmación
    return res.status(200).json({
      mensaje: activo
        ? 'Establecimiento habilitado correctamente'
        : 'Establecimiento deshabilitado correctamente',
      establecimiento
    });
  } catch (error) {
    // Error previsto: trae su código (400, 404 o 409)
    if (error.status) {
      return res.status(error.status).json({ mensaje: error.message });
    }

    // Error inesperado: se informa al usuario y el estado anterior se conserva
    console.error('Error al cambiar el estado del establecimiento:', error);
    return res.status(500).json({
      mensaje: 'No se pudo cambiar el estado del establecimiento. Inténtalo de nuevo más tarde.'
    });
  }
};

module.exports = {
  deshabilitarEstablecimiento: crearControlador(false),
  habilitarEstablecimiento: crearControlador(true)
};