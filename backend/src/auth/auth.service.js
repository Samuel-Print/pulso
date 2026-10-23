const bcrypt = require('bcrypt'); // bcrypt: compara contraseñas cifradas. 
const jwt = require('jsonwebtoken'); //jwt: crea el token de sesión
const User = require('../users/user.model'); // Modelo de usuario, para buscar en la colección "usuarios" de MongoDB

// Mismo mensaje si falla el correo o la contraseña (criterio 8 de las historias)
const INVALID_CREDENTIALS = 'Los datos ingresados no son válidos';

// Hash falso: se compara contra él cuando el correo no existe,
// para que la respuesta tarde igual y no se pueda adivinar qué correos están registrados
const DUMMY_HASH = bcrypt.hashSync('contrasena-falsa', 10);

// Crea un error con el código HTTP que el controlador debe devolver (401, 403...)
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// Recibe el correo (ya limpio) y la contraseña que escribió la persona
const login = async ({ correo, contrasena }) => {
  // Busca al usuario por correo. El hash no viene por defecto (select: false),
  // por eso se pide con "+contrasenaHash"
  const user = await User.findOne({ correo }).select('+contrasenaHash');

  // Compara la contraseña escrita con el hash guardado (o con el falso si no existe el usuario)
  const passwordOk = await bcrypt.compare(
    contrasena,
    user ? user.contrasenaHash : DUMMY_HASH
  );

  // Correo no existe o contraseña incorrecta: mismo error 401 en ambos casos
  if (!user || !passwordOk) {
    throw createError(401, INVALID_CREDENTIALS);
  }

  // Cuenta deshabilitada: solo se avisa si la contraseña ya fue correcta
  if (!user.activo) {
    throw createError(403, 'Tu cuenta está deshabilitada');
  }

  // Crea el token con el id y el rol, firmado con la clave secreta del .env.
  // Vence en 8 horas, salvo que JWT_EXPIRES_IN diga otra cosa
  const token = jwt.sign(
    { id: user.id, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  // Respuesta: el token y los datos básicos (nunca la contraseña ni el hash)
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

// Se exporta para usarla en auth.controller.js
module.exports = { login };