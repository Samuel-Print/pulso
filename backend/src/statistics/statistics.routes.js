const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { getEstablishments } = require('./statistics.controller');

const router = express.Router();

// GET /api/statistics/establishments
// Only the administrator sees the statistics: first the JWT is verified, then the role.
router.get('/establishments', verifyToken, verifyRole('administrador'), getEstablishments);

module.exports = router;
