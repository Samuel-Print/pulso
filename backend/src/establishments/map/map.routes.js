
const express = require('express');
const { getMap, getMapDetail } = require('./map.controller');

const router = express.Router();

// GET /api/establishments/map
router.get('/', getMap);

// GET /api/establishments/map/:id
router.get('/:id', getMapDetail);

module.exports = router;
