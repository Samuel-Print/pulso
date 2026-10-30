const express = require('express');
const {getLegal} = require('./legal.controller');
const router = express.Router();

//get api/legal, devuelve los textos legales para que el usuario los lea antes de registrarse
router.get('/', getLegal);

module.exports = router;