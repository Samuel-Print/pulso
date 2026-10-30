// Valid email pattern: text + @ + text + dot + text, no spaces
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Middleware: checks the login data before it reaches the controller
// next = function that lets the request continue to the next step
const validateLogin = (req, res, next) => {
  // In Express 5, req.body is undefined when no JSON body arrives.
  // The "?? {}" prevents the program from crashing in that case
  const { correo, contrasena } = req.body ?? {};
  // Errors found are collected here, one per field
  const errores = {};

  // Email: must be a string, not empty and have an email format
  if (typeof correo !== 'string' || correo.trim() === '') {
    errores.correo = 'El correo electrónico es obligatorio';
  } else if (!EMAIL_REGEX.test(correo.trim())) {
    errores.correo = 'El correo electrónico no tiene un formato válido';
  }

  // Password: must be a string and not empty
  if (typeof contrasena !== 'string' || contrasena === '') {
    errores.contrasena = 'La contraseña es obligatoria';
  }

  // If there is at least one error, answer 400 and stop here (it does not reach the controller)
  if (Object.keys(errores).length > 0) {
    return res.status(400).json({
      mensaje: 'Revisa los datos ingresados',
      errores
    });
  }

  // Remove spaces and convert to lowercase, to search it correctly in the database
  req.body.correo = correo.trim().toLowerCase();

  // Everything is fine: let the request continue to the controller
  next();
};

// Exported to be used in auth.routes.js
module.exports = { validateLogin };