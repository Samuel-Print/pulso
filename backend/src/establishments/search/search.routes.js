const express = require('express');
const { buscar } = require('./search.controller');

const router = express.Router();

// GET /api/establishments/search?q=texto  (public: the citizen does not need to log in)
router.get('/', buscar);

module.exports = router;