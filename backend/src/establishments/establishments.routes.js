const express = require('express');
const mapRoutes = require('./map/map.routes');

const router = express.Router();

router.use('/map', mapRoutes); // GET /api/establishments/map

module.exports = router;