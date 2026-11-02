const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { deshabilitarCuenta, habilitarCuenta } = require('./account.status.controller');

const router = express.Router();

// Only administrators can change account status
const soloAdmin = [verifyToken, verifyRole('administrador')];

// Disable an account
router.patch('/:id/deshabilitar', ...soloAdmin, deshabilitarCuenta);

// Enable an account
router.patch('/:id/habilitar', ...soloAdmin, habilitarCuenta);

module.exports = router;