const express = require('express');
const verifyToken = require('../shared/middlewares/verifyToken');
const verifyRole = require('../shared/middlewares/verifyRole');
const { uploadPhotos } = require('./catalog.upload');
const {
  createProduct,
  listOwnProducts,
  getOwnProduct,
  updateProduct,
  publishProduct,
  publishCatalog,
  listPublishedProducts
} = require('./catalog.controller');

const router = express.Router();

// El login pone en el JWT el claim "rol" en minúscula, por eso se usa verifyRole
// (igual que las rutas /propios de establishments).
const gestion = [verifyToken, verifyRole('vendedor', 'administrador')];

// CLIENTE (público, sin login): productos publicados de la mini-tienda
// GET /api/catalog/publico/establecimientos/:establecimientoId/productos
router.get('/publico/establecimientos/:establecimientoId/productos', listPublishedProducts);

// ADM-11 / VEN-12: registrar el catálogo manualmente (multipart/form-data con fotos)
// POST /api/catalog/productos
router.post('/productos', ...gestion, uploadPhotos, createProduct);

// Revisar el catálogo antes de publicar
// GET /api/catalog/productos?establecimientoId=...&estadoPublicacion=borrador
router.get('/productos', ...gestion, listOwnProducts);
router.get('/productos/:id', ...gestion, getOwnProduct);

// Corregir un producto
router.patch('/productos/:id', ...gestion, uploadPhotos, updateProduct);

// Publicar un producto / todo el catálogo pendiente (sin IA)
router.post('/productos/:id/publicar', ...gestion, publishProduct);
router.post('/establecimientos/:establecimientoId/publicar', ...gestion, publishCatalog);

module.exports = router;