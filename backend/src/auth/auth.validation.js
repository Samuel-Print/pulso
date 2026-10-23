// Patrón de un correo válido: texto + @ + texto + punto + texto, sin espacios
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Middleware: revisa los datos del login antes de llegar al controlador
// next = función que deja pasar la petición al siguiente paso
const validateLogin = (req, res, next) => {
  // En Express 5, req.body es undefined si no llega un cuerpo JSON.
  // El "?? {}" evita que el programa se caiga en ese caso
  const { correo, contrasena } = req.body ?? {};
  // Aquí se acumulan los errores encontrados, uno por campo
  const errores = {};

  // Correo: debe ser texto, no estar vacío y tener formato de correo
  if (typeof correo !== 'string' || correo.trim() === '') {
    errores.correo = 'El correo electrónico es obligatorio';
  } else if (!EMAIL_REGEX.test(correo.trim())) {
    errores.correo = 'El correo electrónico no tiene un formato válido';
  }

  // Contraseña: debe ser texto y no estar vacía
  if (typeof contrasena !== 'string' || contrasena === '') {
    errores.contrasena = 'La contraseña es obligatoria';
  }

  // Si hay al menos un error, responde 400 y corta aquí (no llega al controlador)
  if (Object.keys(errores).length > 0) {
    return res.status(400).json({
      mensaje: 'Revisa los datos ingresados',
      errores
    });
  }

  // Quita espacios y pasa a minúscula, para buscarlo bien en la base de datos
  req.body.correo = correo.trim().toLowerCase();

  // Todo bien: deja pasar la petición al controlador
  next();
};

// Se exporta para usarlo en auth.routes.js
module.exports = { validateLogin };