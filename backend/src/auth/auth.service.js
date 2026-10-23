const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../users/user.model');

// Mismo mensaje para correo o contraseña incorrectos (criterio 8 de las historias)
const INVALID_CREDENTIALS = 'Los datos ingresados no son válidos';

// Contraseña cifrada falsa: se compara contra ella cuando el correo no existe,
// para que la respuesta tarde parecido y no se pueda adivinar qué correos están registrados
const DUMMY_HASH = bcrypt.hashSync('contrasena-falsa', 10);

// Crea un error con el código HTTP que debe devolver el controlador
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const login = async ({ correo, contrasena }) => {
  // La contraseña no viene por defecto (select: false), hay que pedirla
  const user = await User.findOne({ correo }).select('+contrasenaHash');

  const passwordOk = await bcrypt.compare(
    contrasena,
    user ? user.contrasenaHash : DUMMY_HASH
  );

  if (!user || !passwordOk) {
    throw createError(401, INVALID_CREDENTIALS);
  }

  // Solo se avisa de la cuenta deshabilitada cuando la contraseña ya fue correcta
  if (!user.activo) {
    throw createError(403, 'Tu cuenta está deshabilitada');
  }

  // El token lleva el id y el rol; verifyToken los deja en req.user
  const token = jwt.sign(
    { id: user.id, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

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

module.exports = { login };