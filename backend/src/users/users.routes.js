const express = require('express');

const { validateRegister } = require('./users.validation');
const { registerSeller, getMyAccount } = require('./users.controller');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');

const router = express.Router();

// GET /api/users/me: authenticated account details

router.post('/register', validateRegister, registerSeller);

router.get('/me', verifyToken, verifyRole('vendedor', 'administrador'), getMyAccount);

module.exports = router;