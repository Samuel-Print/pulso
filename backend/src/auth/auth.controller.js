// Importa el servicio, que es quien hace el trabajo del login
const authService = require('./auth.service');

// Se ejecuta cuando llega un POST a /api/auth/login (ya validado por validateLogin)
// req = la petición (trae correo y contraseña), res = la respuesta que enviamos
const login = async (req, res) => {
  try {
    // Llama al servicio y espera el resultado (token y datos del usuario)
    const result = await authService.login(req.body);

    // Login exitoso: responde 200 con el token y los datos del usuario
    return res.status(200).json(result);
  } catch (error) {
    // Error previsto: trae un código (401 credenciales incorrectas, 403 cuenta deshabilitada)
    if (error.status) {
      return res.status(error.status).json({ mensaje: error.message });
    }

    // Error inesperado: el detalle se ve solo en la consola, no se muestra al usuario
    console.error('Error en el login:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
};

// Se exporta para usarla en auth.routes.js
module.exports = { login };