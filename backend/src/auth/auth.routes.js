const express = require('express');
// Login data validator and the controller that runs the login
const { validateLogin } = require('./auth.validation');
const { login } = require('./auth.controller');

// Router: groups the authentication routes
const router = express.Router();

// POST /api/auth/login: first the data is validated, then the login runs
router.post('/login', validateLogin, login);

// Exported to be mounted in app.js
module.exports = router;