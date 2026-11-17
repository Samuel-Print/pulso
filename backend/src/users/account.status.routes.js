const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { listar, deshabilitarCuenta, habilitarCuenta } = require('./account.status.controller');

const router = express.Router();

// Only administrators can see and change accounts
const soloAdmin = [verifyToken, verifyRole('administrador')];

// NEW: list accounts (GET /api/users)
router.get('/', ...soloAdmin, listar);

// Disable an account
router.patch('/:id/deshabilitar', ...soloAdmin, deshabilitarCuenta);

// Enable an account
router.patch('/:id/habilitar', ...soloAdmin, habilitarCuenta);

module.exports = router;