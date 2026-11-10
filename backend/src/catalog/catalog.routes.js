const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { uploadPhotos } = require('./catalog.upload');
const {
  listCategories,
  createProduct,
  listOwnProducts,
  getOwnProduct,
  updateProduct,
  publishProduct,
  publishCatalog,
  listPublishedProducts
} = require('./catalog.controller');

const router = express.Router();

// The login puts the "rol" claim in lowercase in the JWT, which is why verifyRole is used
// (same as the /propios routes of establishments).
const gestion = [verifyToken, verifyRole('vendedor', 'administrador')];

// CUSTOMER (public, no login): published products of the mini-store
// GET /api/catalog/publico/establecimientos/:establecimientoId/productos
router.get('/publico/establecimientos/:establecimientoId/productos', listPublishedProducts);

// Active categories to fill the category selector of the product form
// GET /api/catalog/categorias
router.get('/categorias', ...gestion, listCategories);

// ADM-11 / VEN-12: register the catalog manually (multipart/form-data with photos)
// POST /api/catalog/productos
router.post('/productos', ...gestion, uploadPhotos, createProduct);

// Review the catalog before publishing
// GET /api/catalog/productos?establecimientoId=...&estadoPublicacion=borrador
router.get('/productos', ...gestion, listOwnProducts);
router.get('/productos/:id', ...gestion, getOwnProduct);

// Fix a product
router.patch('/productos/:id', ...gestion, uploadPhotos, updateProduct);

// Publish one product / the whole pending catalog (without AI)
router.post('/productos/:id/publicar', ...gestion, publishProduct);
router.post('/establecimientos/:establecimientoId/publicar', ...gestion, publishCatalog);

module.exports = router;