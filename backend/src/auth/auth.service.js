const bcrypt = require('bcrypt'); // bcrypt: compares encrypted passwords
const jwt = require('jsonwebtoken'); // jwt: creates the session token
const User = require('../users/user.model'); // User model, to search the "usuarios" collection in MongoDB

// Same message whether the email or the password fails (acceptance criterion 8 of the user stories)
const INVALID_CREDENTIALS = 'Los datos ingresados no son válidos';

// Fake hash: it is compared against when the email does not exist,
// so the response takes the same time and nobody can guess which emails are registered
const DUMMY_HASH = bcrypt.hashSync('contrasena-falsa', 10);

// Creates an error with the HTTP code the controller must return (401, 403...)
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Receives the email (already clean) and the password the person typed
const login = async ({ correo, contrasena }) => {
  // Search the user by email. The hash is not returned by default (select: false),
  // so it is requested with "+contrasenaHash"
  const user = await User.findOne({ correo }).select('+contrasenaHash');

  // Compare the typed password with the stored hash (or with the fake one if the user does not exist)
  const passwordOk = await bcrypt.compare(
    contrasena,
    user ? user.contrasenaHash : DUMMY_HASH
  );

  // Email does not exist or wrong password: same 401 error in both cases
  if (!user || !passwordOk) {
    throw createError(401, INVALID_CREDENTIALS);
  }

  // Disabled account: this is only reported once the password was correct
  if (!user.activo) {
    throw createError(403, 'Tu cuenta está deshabilitada');
  }

  // Create the token with the id and the role, signed with the secret key from .env.
  // It expires in 8 hours, unless JWT_EXPIRES_IN says otherwise
  const token = jwt.sign(
    { id: user.id, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  // Response: the token and the basic data (never the password or the hash)
  return {
    token,
    usuario: {
      id: user.id,
      nombreCompleto: user.nombreCompleto,
      correo: user.correo,
      rol: user.rol
    }
  };
};

// Exported to be used in auth.controller.js
module.exports = { login };