const express = require('express');
const {getLegal} = require('./legal.controller');
const router = express.Router();

// GET /api/legal: returns the legal texts so users can read them before registering.
router.get('/', getLegal);

module.exports = router;