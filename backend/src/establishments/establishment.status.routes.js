const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const {
  deshabilitarEstablecimiento,
  habilitarEstablecimiento
} = require('./establishment.status.controller');

const router = express.Router();

// Vendedor y administrador pueden cambiar el estado de un establecimiento
const gestion = [verifyToken, verifyRole('vendedor', 'administrador')];

// PATCH /api/establishments/:id/deshabilitar
router.patch('/:id/deshabilitar', ...gestion, deshabilitarEstablecimiento);

// PATCH /api/establishments/:id/habilitar
router.patch('/:id/habilitar', ...gestion, habilitarEstablecimiento);

module.exports = router;