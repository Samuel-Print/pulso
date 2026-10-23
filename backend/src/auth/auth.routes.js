const express = require('express');
const { validateLogin } = require('./auth.validation');
const { login } = require('./auth.controller');

const router = express.Router();

// POST /api/auth/login: primero se validan los datos y luego se ejecuta el login
router.post('/login', validateLogin, login);

module.exports = router;