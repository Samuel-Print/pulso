const express = require('express');

//validador de los datos, controladores y proteccion del admin
const { validateRegister } = require('./users.validation');
const { registerSeller, registerAdmin } = require('./users.controller');
const verifyAdminCode = require('../shared/middlewares/verifyAdminCode');

//router agrupa las rutas
const router = express.Router();

//POST/Api/users/register/vendedor
router.post('/register/vendedor', validateRegister, registerSeller);

//POST/Api/users/register/admin
router.post('/register/admin', verifyAdminCode, validateRegister,  registerAdmin);

//se exporta para dejarlo en app.js
module.exports = router;