const express = require('express');
const verifyToken = require('../../shared/middlewares/verifyToken');
const verifyRole = require('../../shared/middlewares/verifyRole');
const { updatePulse, listPulses } = require('./pulse.controller');

const router = express.Router();

// Seller and administrator manage the pulso of their own businesses
const gestion = [verifyToken, verifyRole('vendedor', 'administrador')];

// PUT /api/establishments/propios/:id/pulso
router.put('/:id/pulso', ...gestion, updatePulse);

// GET /api/establishments/propios/:id/pulsos
router.get('/:id/pulsos', ...gestion, listPulses);

module.exports = router;