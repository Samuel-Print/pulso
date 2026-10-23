const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateLogin = (req, res, next) => {
  // En Express 5, req.body es undefined si no llega un cuerpo JSON
  const { correo, contrasena } = req.body ?? {};
  const errores = {};

  if (typeof correo !== 'string' || correo.trim() === '') {
    errores.correo = 'El correo electrónico es obligatorio';
  } else if (!EMAIL_REGEX.test(correo.trim())) {
    errores.correo = 'El correo electrónico no tiene un formato válido';
  }

  if (typeof contrasena !== 'string' || contrasena === '') {
    errores.contrasena = 'La contraseña es obligatoria';
  }

  if (Object.keys(errores).length > 0) {
    return res.status(400).json({
      mensaje: 'Revisa los datos ingresados',
      errores
    });
  }

  // Deja el correo limpio para buscarlo en la base de datos
  req.body.correo = correo.trim().toLowerCase();

  next();
};

module.exports = { validateLogin };