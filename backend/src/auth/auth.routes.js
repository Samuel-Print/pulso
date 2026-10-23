const express = require('express');
// Validador de los datos del login y controlador que ejecuta el login
const { validateLogin } = require('./auth.validation');
const { login } = require('./auth.controller');

// Router: agrupa las rutas de autenticación
const router = express.Router();

// POST /api/auth/login: primero se validan los datos y luego se ejecuta el login
router.post('/login', validateLogin, login);

// Se exporta para montarlo en server.js
module.exports = router;