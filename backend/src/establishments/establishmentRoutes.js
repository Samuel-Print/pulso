const { Router } = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const {
  listarEstablecimientosPropios,
  verEstablecimientoPropio
} = require('./establishmentController');

const router = Router();
const rolesGestion = verifyRole('vendedor', 'administrador');

// GET /api/establecimientos/propios
router.get('/propios', verifyToken, rolesGestion, listarEstablecimientosPropios);

// GET /api/establecimientos/propios/:id
router.get('/propios/:id', verifyToken, rolesGestion, verEstablecimientoPropio);

module.exports = router;