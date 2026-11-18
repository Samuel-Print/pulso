const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { getEstablishments, getReactivation } = require('./statistics.controller');

const router = express.Router();

// Only the administrator sees the statistics: first the JWT is verified, then the role.
const onlyAdministrator = [verifyToken, verifyRole('administrador', 'admin')];

// GET /api/statistics/establishments
router.get('/establishments', ...onlyAdministrator, getEstablishments);

// GET /api/statistics/reactivation
router.get('/reactivation', ...onlyAdministrator, getReactivation);

module.exports = router;
