const authService = require('./auth.service');

const login = async (req, res) => {
  try {
    const result = await authService.login(req.body);
    return res.status(200).json(result);
  } catch (error) {
    // Errores previstos (credenciales inválidas, cuenta deshabilitada)
    if (error.status) {
      return res.status(error.status).json({ mensaje: error.message });
    }

    // Cualquier otro error: se registra en consola y no se muestra el detalle al usuario
    console.error('Error en el login:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
};

module.exports = { login };