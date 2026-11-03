const crypto = require('node:crypto');
const bcrypt = require('bcrypt');
const User = require('../../users/user.model');
const Recovery = require('./recovery.model');
const { sendRecoveryCode } = require('./mail.service');

const CODE_MINUTES = 10; // How long the emailed code is valid
const RESET_MINUTES = 10; // How long the person has to set the new password after verifying
const RESEND_SECONDS = 60; // Minimum wait between two emails (the front shows the same countdown)
const MAX_ATTEMPTS = 5; // Tries allowed per code

const INVALID_CODE = 'El código no es válido o ya venció';
const EXPIRED_RESET = 'La verificación venció. Solicita un nuevo código';

// Creates an error with the HTTP code the controller must return
const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// HMAC-SHA256 of a value. Codes and tokens are stored hashed, never in plain text
const hash = (value) => {
  const secret = process.env.RECOVERY_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error('Falta RECOVERY_SECRET o JWT_SECRET en el archivo .env');
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
};

// Constant-time comparison of two hex hashes
const safeEqual = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// STEP 1: creates a code and emails it.
// It returns nothing and never throws if the email does not exist, so the answer is always
// the same and nobody can find out which emails are registered
const solicitarCodigo = async ({ correo }) => {
  const user = await User.findOne({ correo });
  if (!user || !user.activo) return;

  // Cooldown: if a code was sent less than RESEND_SECONDS ago, do not send another one
  const existing = await Recovery.findOne({ usuario: user._id });
  if (existing && Date.now() - existing.ultimoEnvio.getTime() < RESEND_SECONDS * 1000) return;

  // randomInt is cryptographically secure; padStart keeps the leading zeros (e.g. 004821)
  const codigo = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const now = new Date();

  // One recovery per user: a new request replaces the previous one (resets attempts and token)
  await Recovery.findOneAndUpdate(
    { usuario: user._id },
    {
      $set: {
        codigoHash: hash(codigo),
        intentos: 0,
        ultimoEnvio: now,
        expiraEn: new Date(now.getTime() + CODE_MINUTES * 60 * 1000)
      },
      $unset: { tokenHash: '' }
    },
    { upsert: true }
  );

  // Not awaited on purpose: sending the email is slow, and waiting for it would make
  // the response time different for registered and unregistered emails
  sendRecoveryCode({ to: user.correo, nombre: user.nombreCompleto, codigo, minutos: CODE_MINUTES }).catch((error) =>
    console.error('Error enviando el código de recuperación:', error)
  );
};

// STEP 2: checks the code. If it is right, returns a one-time token for step 3
const verificarCodigo = async ({ correo, codigo }) => {
  const user = await User.findOne({ correo });
  if (!user) throw createError(400, INVALID_CODE);

  // The attempt is counted BEFORE comparing, in one atomic operation, so parallel
  // requests cannot get more than MAX_ATTEMPTS tries. It only matches a live, unused code
  const recovery = await Recovery.findOneAndUpdate(
    {
      usuario: user._id,
      codigoHash: { $ne: null },
      expiraEn: { $gt: new Date() },
      intentos: { $lt: MAX_ATTEMPTS }
    },
    { $inc: { intentos: 1 } },
    { new: true }
  );

  if (!recovery || !safeEqual(recovery.codigoHash, hash(codigo))) {
    throw createError(400, INVALID_CODE);
  }

  // Correct code: it is discarded (cannot be reused) and a one-time token is created.
  // Only the hash of the token is stored
  const resetToken = crypto.randomBytes(32).toString('hex');
  await Recovery.updateOne(
    { _id: recovery._id },
    {
      $set: {
        tokenHash: hash(resetToken),
        expiraEn: new Date(Date.now() + RESET_MINUTES * 60 * 1000)
      },
      $unset: { codigoHash: '' }
    }
  );

  return { resetToken };
};

// STEP 3: saves the new password using the token from step 2 (it works only once)
const restablecerContrasena = async ({ resetToken, contrasena }) => {
  const tokenHash = hash(resetToken);

  const recovery = await Recovery.findOne({ tokenHash, expiraEn: { $gt: new Date() } });
  if (!recovery) throw createError(410, EXPIRED_RESET);

  const user = await User.findById(recovery.usuario).select('+contrasenaHash');
  if (!user || !user.activo) throw createError(410, EXPIRED_RESET);

  // The step-3 text asks for a password that was not used before
  if (await bcrypt.compare(contrasena, user.contrasenaHash)) {
    throw createError(400, 'Elige una contraseña diferente a la anterior');
  }

  const contrasenaHash = await bcrypt.hash(contrasena, 10);

  // The token is consumed here: if two requests arrive together, only one finds it
  const consumed = await Recovery.findOneAndDelete({ _id: recovery._id, tokenHash });
  if (!consumed) throw createError(410, EXPIRED_RESET);

  await User.updateOne({ _id: user._id }, { $set: { contrasenaHash } });
};

module.exports = { solicitarCodigo, verificarCodigo, restablecerContrasena };