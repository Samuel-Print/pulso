const express = require('express');

// Middlewares: verifyToken checks the JWT, verifyRole checks the user's role
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { validateRegister, validateUpdateAccount } = require('./users.validation');
const { registerSeller, getMyAccount, updateMyAccount } = require('./users.controller');

// Router: groups the user routes
const router = express.Router();

// POST /api/users/register
// Every registration through the API creates a seller
router.post('/register', validateRegister, registerSeller);

// GET /api/users/me: view the user's own account (administrator and seller)
router.get('/me', verifyToken, verifyRole('administrador', 'vendedor'), getMyAccount);

// PATCH /api/users/me: edit the user's own account (ADM-05 and VEN-05)
// Order: verify token -> verify role -> validate data -> update
router.patch(
    '/me',
    verifyToken,
    verifyRole('administrador', 'vendedor'),
    validateUpdateAccount,
    updateMyAccount
);

// Exported to be mounted in app.js
module.exports = router;