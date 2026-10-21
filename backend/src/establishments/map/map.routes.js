const express = require('express');
const { getMap, getMapDetail } = require('./map.controller');

const router = express.Router();

router.get('/', getMap); // GET /api/establishments/map
router.get('/:id', getMapDetail); // GET /api/establishments/map/est-001

module.exports = router;