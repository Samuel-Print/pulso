const express = require('express');
const rateLimit = require('express-rate-limit');
// Data validators and the controllers that run each action
const {
  validateLogin,
  validateRecoveryRequest,
  validateRecoveryVerify,
  validateRecoveryReset
} = require('./auth.validation');
const { login } = require('./auth.controller');
const { solicitar, verificar, restablecer } = require('./recovery/recovery.controller');

// Router: groups the authentication routes
const router = express.Router();

// Limits how many requests one IP can make in 15 minutes (brute-force protection)
const limiter = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { mensaje: 'Demasiados intentos. Intenta de nuevo en unos minutos.' }
  });

// POST /api/auth/login: first the data is validated, then the login runs
router.post('/login', validateLogin, login);

// Password recovery (3 steps)
// router.post('/recuperar/solicitar', limiter(5), validateRecoveryRequest, solicitar);
// router.post('/recuperar/verificar', limiter(10), validateRecoveryVerify, verificar);
// router.post('/recuperar/restablecer', limiter(10), validateRecoveryReset, restablecer);

// Exported to be mounted in app.js
module.exports = router;