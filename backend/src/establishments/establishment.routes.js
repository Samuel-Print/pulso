const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const authorizeRoles = require('../shared/middlewares/authorizeRoles');
const verifyRole = require('../shared/middlewares/verifyRole');
const { ROLES } = require('../shared/utils/roles');
const {
  createEstablishment,
  listarEstablecimientosPropios,
  verEstablecimientoPropio,
  vincularCanalesVenta,
  updateEstablishment
} = require('./establishment.controller');
const { listCategories } = require('./category.controller');
const mapRoutes = require('./map/map.routes');
const searchRoutes = require('./search/search.routes');
const { getRecientes } = require('./recent/recent.controller');
const { filtrarEstablecimientos } = require('./filter/filter.controller');
const { explorarEstablecimientos, verNegocioExplorar } = require('./explore/explore.controller');
const pulseRoutes = require('./pulse/pulse.routes');

const router = express.Router();

// CLI-06: map of establishments. Public on purpose: the citizen does not need to log in.
// GET /api/establishments/map and GET /api/establishments/map/:id
router.use('/map', mapRoutes);

// "Mi pulso": save the status and the note, and read the history of a business
// PUT /api/establishments/propios/:id/pulso and GET /api/establishments/propios/:id/pulsos
router.use('/propios', pulseRoutes);

// ADM-20, VEN-21 and CLI-03: search establishments by name or related information. Public.
// GET /api/establishments/search?q=texto
router.use('/search', searchRoutes);

// Landing page: the most recently created enabled establishments. Public on purpose.
// GET /api/establishments/recientes?limit=4
router.get('/recientes', getRecientes);

// HU-06: register an establishment (Admin and Seller).
// First the JWT is verified (RS-01/RS-06), then the role (RS-04/RS-08).
router.post(
  '/',
  verifyToken,
  verifyRole('vendedor', 'administrador'),
  createEstablishment
);

// ADM-18: list and view the establishments owned by the logged-in user.
// NOTE: these two routes use verifyRole (claim "rol", lowercase, which is what
// the login puts in the JWT) while the POST above uses authorizeRoles
// (claim "role", uppercase). Pending team decision on a single role middleware.
const rolesGestion = verifyRole('vendedor', 'administrador');

// Active categories for the selector of the establishment form (HU-06).
// GET /api/establishments/categories
router.get('/categories', verifyToken, rolesGestion, listCategories);

// HU-17 / ADM-17 / VEN-18: link or update sales channels on an owned establishment.
// PUT /api/establishments/propios/:id/canales-venta
router.put(
  '/propios/:id/canales-venta',
  verifyToken,
  rolesGestion,
  vincularCanalesVenta
);

// Explorar negocios: read-only list of every enabled establishment (any owner), with search and filters.
// GET /api/establishments/explorar?q=&categoria=&zona=&estadoAtencion=&estadoNegocio=&page=&limit=
router.get('/explorar', verifyToken, rolesGestion, explorarEstablecimientos);

// GET /api/establishments/explorar/:id (read only detail of any enabled business)
router.get('/explorar/:id', verifyToken, rolesGestion, verNegocioExplorar);

// GET /api/establishments/propios
router.get('/propios', verifyToken, rolesGestion, listarEstablecimientosPropios);

// GET /api/establishments/propios/:id
router.get('/propios/:id', verifyToken, rolesGestion, verEstablecimientoPropio);

// ADM-14 and VEN-15: edit an establishment owned by the logged-in user.
// PATCH and PUT behave the same: only the fields sent are changed.
router.patch('/propios/:id', verifyToken, rolesGestion, updateEstablishment);
router.put('/propios/:id', verifyToken, rolesGestion, updateEstablishment);

// ADM-21 and VEN-22: filter establishments by category, zone, attention status and business status.
// GET /api/establishments/filtrar?categoria=...&zona=...&estadoAtencion=...&estadoNegocio=...
router.get('/filtrar', verifyToken, rolesGestion, filtrarEstablecimientos);

// CLI-04: same filters for the citizen. Public on purpose, like the map.
// GET /api/establishments/publico/filtrar
router.get('/publico/filtrar', filtrarEstablecimientos);

module.exports = router;