// Valid email pattern: text + @ + text + dot + text, no spaces
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same password rule used at registration (single source of truth in users.validation.js)
const { PASSWORD_REGEX, PASSWORD_MAX_BYTES } = require('../users/users.validation');

// Answers 400 with the errors found, in the same format for every validator
const rejectWith = (res, errores) =>
  res.status(400).json({ mensaje: 'Revisa los datos ingresados', errores });

// Returns an error message for the email, or null if it is valid
const checkEmail = (correo) => {
  if (typeof correo !== 'string' || correo.trim() === '') {
    return 'El correo electrónico es obligatorio';
  }
  if (!EMAIL_REGEX.test(correo.trim())) {
    return 'El correo electrónico no tiene un formato válido';
  }
  return null;
};

// Middleware: checks the login data before it reaches the controller
// next = function that lets the request continue to the next step
const validateLogin = (req, res, next) => {
  // In Express 5, req.body is undefined when no JSON body arrives.
  // The "?? {}" prevents the program from crashing in that case
  const { correo, contrasena } = req.body ?? {};
  // Errors found are collected here, one per field
  const errores = {};

  const errorCorreo = checkEmail(correo);
  if (errorCorreo) errores.correo = errorCorreo;

  // Password: must be a string and not empty
  if (typeof contrasena !== 'string' || contrasena === '') {
    errores.contrasena = 'La contraseña es obligatoria';
  }

  // If there is at least one error, answer 400 and stop here (it does not reach the controller)
  if (Object.keys(errores).length > 0) return rejectWith(res, errores);

  // Remove spaces and convert to lowercase, to search it correctly in the database
  req.body.correo = correo.trim().toLowerCase();

  // Everything is fine: let the request continue to the controller
  next();
};

// Recovery step 1: only the email is needed
const validateRecoveryRequest = (req, res, next) => {
  const { correo } = req.body ?? {};
  const errorCorreo = checkEmail(correo);
  if (errorCorreo) return rejectWith(res, { correo: errorCorreo });

  req.body.correo = correo.trim().toLowerCase();
  next();
};

// Recovery step 2: email and the 6-digit code
const validateRecoveryVerify = (req, res, next) => {
  const { correo, codigo } = req.body ?? {};
  const errores = {};

  const errorCorreo = checkEmail(correo);
  if (errorCorreo) errores.correo = errorCorreo;

  if (typeof codigo !== 'string' || !/^\d{6}$/.test(codigo)) {
    errores.codigo = 'El código debe tener 6 dígitos';
  }

  if (Object.keys(errores).length > 0) return rejectWith(res, errores);

  req.body.correo = correo.trim().toLowerCase();
  next();
};

// Recovery step 3: the one-time token (64 hex characters) and the new password
const validateRecoveryReset = (req, res, next) => {
  const { resetToken, contrasena } = req.body ?? {};
  const errores = {};

  if (typeof resetToken !== 'string' || !/^[a-f0-9]{64}$/.test(resetToken)) {
    errores.resetToken = 'El código de verificación no es válido';
  }

  if (typeof contrasena !== 'string' || contrasena === '') {
    errores.contrasena = 'La contraseña es obligatoria';
  } else if (Buffer.byteLength(contrasena, 'utf8') > PASSWORD_MAX_BYTES) {
    // bcrypt only uses the first 72 bytes of the password
    errores.contrasena = 'La contraseña es demasiado larga (máximo 72 caracteres)';
  } else if (!PASSWORD_REGEX.test(contrasena)) {
    errores.contrasena = 'La contraseña no cumple los requisitos de seguridad';
  }

  if (Object.keys(errores).length > 0) return rejectWith(res, errores);

  next();
};

// Exported to be used in auth.routes.js
module.exports = { validateLogin, validateRecoveryRequest, validateRecoveryVerify, validateRecoveryReset };