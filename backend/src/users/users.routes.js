const express = require('express');

const { validateRegister } = require('./users.validation');
const { registerSeller } = require('./users.controller');

const router = express.Router();

// POST /api/users/register
// Todo registro por la API crea un vendedor
router.post('/register', validateRegister, registerSeller);

module.exports = router;