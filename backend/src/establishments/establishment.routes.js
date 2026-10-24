const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const authorizeRoles = require('../shared/middlewares/authorizeRoles');
const { ROLES } = require('../shared/utils/roles');
const { createEstablishment } = require('./establishment.controller');

const router = express.Router();

// HU-06: register an establishment (Admin and Seller).
// First the JWT is verified (RS-01/RS-06), then the role (RS-04/RS-08).
router.post(
  '/',
  verifyToken,
  authorizeRoles(ROLES.ADMIN, ROLES.SELLER),
  createEstablishment
);

module.exports = router;
