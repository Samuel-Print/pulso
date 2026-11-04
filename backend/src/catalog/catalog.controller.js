const mongoose = require('mongoose');
const Product = require('./catalog.model');
const Establishment = require('../establishments/establishment.model');
const { ORIGINS, PUBLICATION_STATES, LIMITS } = require('./catalog.constants');
const {
  validateProductInput,
  getMissingFieldsForPublish,
  isValidId
} = require('./catalog.validator');
const { toPublicPath, removeStoredFiles, removeUploadedFiles } = require('./catalog.upload');

const VALIDATION_MESSAGE = 'Hay campos con errores. Corrígelos e inténtalo de nuevo.';

// El id del usuario viaja en el JWT ("id", "_id" o "sub"), igual que en establishments
const getUserId = (user) => {
  const id = user?.id ?? user?._id ?? user?.sub;
  return mongoose.isValidObjectId(id) ? String(id) : null;
};

const unauthorized = (res) =>
  res.status(401).json({ mensaje: 'No se pudo identificar al usuario. Inicia sesión de nuevo.' });

// Un establecimiento ajeno responde igual que uno que no existe (404)
const ownsEstablishment = (establecimientoId, userId) =>
  Establishment.exists({ _id: establecimientoId, propietarioId: userId, activo: true });

// Busca un producto SOLO si pertenece a un establecimiento del usuario
const findOwnedProduct = async (productId, userId) => {
  const product = await Product.findById(productId);
  if (!product) return null;
  const owned = await Establishment.exists({ _id: product.establecimientoId, propietarioId: userId });
  return owned ? product : null;
};

const handleError = (res, error, action) => {
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({
      mensaje: VALIDATION_MESSAGE,
      errores: Object.values(error.errors).map((e) => ({ campo: e.path, mensaje: e.message }))
    });
  }
  console.error(`Error ${action}:`, error.message);
  if (error.errInfo) console.error(JSON.stringify(error.errInfo, null, 2));
  return res.status(500).json({ mensaje: `No se pudo ${action}. Inténtalo de nuevo más tarde.` });
};

// "fotosEliminar" puede llegar como arreglo, como texto JSON o como un solo valor
const parseList = (raw) => {
  if (raw === undefined || raw === null || raw === '') return [];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      // no era JSON: se toma como un solo valor
    }
    return [raw];
  }
  return [];
};

// ---------------------------------------------------------------------------
// ADM-11 / VEN-12 · Criterio 1: cargar la información del catálogo manualmente.
// POST /api/catalog/productos   (multipart/form-data o JSON)
// Crea el producto como BORRADOR para poder revisarlo antes de publicar.
// ---------------------------------------------------------------------------
const createProduct = async (req, res) => {
  const files = req.files ?? [];
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      await removeUploadedFiles(files);
      return unauthorized(res);
    }

    const body = req.body ?? {};
    const { errors, data } = validateProductInput(body);

    if (!isValidId(body.establecimientoId)) {
      errors.unshift({ campo: 'establecimientoId', mensaje: 'Selecciona el establecimiento del producto.' });
    }
    if (errors.length > 0) {
      await removeUploadedFiles(files);
      return res.status(400).json({ mensaje: VALIDATION_MESSAGE, errores: errors });
    }

    if (!(await ownsEstablishment(body.establecimientoId, userId))) {
      await removeUploadedFiles(files);
      return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
    }

    // Mismo nombre en el mismo establecimiento (sin distinguir mayúsculas ni tildes)
    const duplicate = await Product.exists({
      establecimientoId: body.establecimientoId,
      nombre: data.nombre,
      activo: true
    }).collation({ locale: 'es', strength: 1 });
    if (duplicate) {
      await removeUploadedFiles(files);
      return res.status(409).json({
        mensaje: 'Ya tienes un producto con ese nombre en este establecimiento.',
        errores: [{ campo: 'nombre', mensaje: 'Ya existe un producto con este nombre.' }]
      });
    }

    const product = await Product.create({
      ...data,
      establecimientoId: body.establecimientoId,
      fotos: files.map(toPublicPath),
      origen: ORIGINS.MANUAL,
      estadoPublicacion: PUBLICATION_STATES.DRAFT,
      activo: true,
      creadoPor: userId
    });

    return res.status(201).json({
      mensaje: 'Producto guardado como borrador. Revísalo y publícalo cuando esté listo.',
      producto: product,
      faltantesParaPublicar: getMissingFieldsForPublish(product)
    });
  } catch (error) {
    await removeUploadedFiles(files);
    return handleError(res, error, 'guardar el producto');
  }
};

// ---------------------------------------------------------------------------
// Criterio 2: revisar el catálogo antes de publicarlo.
// GET /api/catalog/productos?establecimientoId=...&estadoPublicacion=borrador
// ---------------------------------------------------------------------------
const listOwnProducts = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) return unauthorized(res);

    const { establecimientoId, estadoPublicacion } = req.query;
    if (!isValidId(establecimientoId)) {
      return res.status(400).json({ mensaje: 'Indica el establecimiento (establecimientoId).' });
    }
    if (estadoPublicacion && !Object.values(PUBLICATION_STATES).includes(estadoPublicacion)) {
      return res.status(400).json({ mensaje: 'El estado de publicación no es válido.' });
    }
    if (!(await ownsEstablishment(establecimientoId, userId))) {
      return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
    }

    const filter = { establecimientoId, activo: true };
    if (estadoPublicacion) filter.estadoPublicacion = estadoPublicacion;

    const productos = await Product.find(filter).sort({ fechaCreacion: -1 }).lean();

    // Cada producto trae qué le falta para poder publicarse
    const revisados = productos.map((p) => ({
      ...p,
      faltantesParaPublicar: getMissingFieldsForPublish(p)
    }));

    return res.status(200).json({
      mensaje: productos.length === 0 ? 'Aún no hay productos en este catálogo' : undefined,
      total: revisados.length,
      listosParaPublicar: revisados.filter(
        (p) => p.estadoPublicacion !== PUBLICATION_STATES.PUBLISHED && p.faltantesParaPublicar.length === 0
      ).length,
      productos: revisados
    });
  } catch (error) {
    return handleError(res, error, 'consultar el catálogo');
  }
};

// GET /api/catalog/productos/:id
const getOwnProduct = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) return unauthorized(res);
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ mensaje: 'El identificador no es válido' });
    }

    const product = await findOwnedProduct(req.params.id, userId);
    if (!product) return res.status(404).json({ mensaje: 'Producto no encontrado' });

    return res.status(200).json({
      producto: product,
      faltantesParaPublicar: getMissingFieldsForPublish(product)
    });
  } catch (error) {
    return handleError(res, error, 'consultar el producto');
  }
};

// ---------------------------------------------------------------------------
// Corregir un producto después de revisarlo (criterio 2).
// PATCH /api/catalog/productos/:id
//  - Solo cambian los campos enviados.
//  - Fotos nuevas (campo "fotos") se agregan; "fotosEliminar" quita las indicadas.
//  - Si el producto ya está publicado, debe seguir completo después del cambio.
// ---------------------------------------------------------------------------
const updateProduct = async (req, res) => {
  const files = req.files ?? [];
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      await removeUploadedFiles(files);
      return unauthorized(res);
    }
    if (!isValidId(req.params.id)) {
      await removeUploadedFiles(files);
      return res.status(400).json({ mensaje: 'El identificador no es válido' });
    }

    const product = await findOwnedProduct(req.params.id, userId);
    if (!product || !product.activo) {
      await removeUploadedFiles(files);
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    const body = req.body ?? {};
    const { errors, data } = validateProductInput(body, { partial: true });

    // Fotos: solo se pueden quitar las que el producto realmente tiene
    const toRemove = parseList(body.fotosEliminar).filter((f) => product.fotos.includes(f));
    const remaining = product.fotos.filter((f) => !toRemove.includes(f));
    if (remaining.length + files.length > LIMITS.MAX_PHOTOS) {
      errors.push({ campo: 'fotos', mensaje: `Un producto puede tener máximo ${LIMITS.MAX_PHOTOS} fotos.` });
    }

    // Nombre repetido en el mismo establecimiento
    if (data.nombre && !errors.some((e) => e.campo === 'nombre')) {
      const duplicate = await Product.exists({
        establecimientoId: product.establecimientoId,
        nombre: data.nombre,
        activo: true,
        _id: { $ne: product._id }
      }).collation({ locale: 'es', strength: 1 });
      if (duplicate) {
        errors.push({ campo: 'nombre', mensaje: 'Ya existe un producto con este nombre.' });
      }
    }

    const nextState = {
      ...product.toObject(),
      ...data,
      fotos: [...remaining, ...files.map(toPublicPath)]
    };

    // Un producto publicado no puede quedar incompleto por una edición
    if (product.estadoPublicacion === PUBLICATION_STATES.PUBLISHED) {
      for (const m of getMissingFieldsForPublish(nextState)) {
        if (!errors.some((e) => e.campo === m.campo)) {
          errors.push({ campo: m.campo, mensaje: `${m.mensaje} Un producto publicado debe estar completo.` });
        }
      }
    }

    if (errors.length > 0) {
      await removeUploadedFiles(files);
      return res.status(400).json({ mensaje: VALIDATION_MESSAGE, errores: errors });
    }

    product.set({ ...data, fotos: nextState.fotos });
    await product.save();
    await removeStoredFiles(toRemove);

    return res.status(200).json({
      mensaje: 'Producto actualizado correctamente',
      producto: product,
      faltantesParaPublicar: getMissingFieldsForPublish(product)
    });
  } catch (error) {
    await removeUploadedFiles(files);
    return handleError(res, error, 'actualizar el producto');
  }
};

// ---------------------------------------------------------------------------
// Criterios 3, 4 y 5: publicar UN producto (sin usar IA).
// POST /api/catalog/productos/:id/publicar
// ---------------------------------------------------------------------------
const publishProduct = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) return unauthorized(res);
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ mensaje: 'El identificador no es válido' });
    }

    const product = await findOwnedProduct(req.params.id, userId);
    if (!product || !product.activo) {
      return res.status(404).json({ mensaje: 'Producto no encontrado' });
    }

    if (product.estadoPublicacion === PUBLICATION_STATES.PUBLISHED) {
      return res.status(200).json({ mensaje: 'Este producto ya estaba publicado.', producto: product });
    }

    // Criterio 3: la información requerida debe estar completa
    const missing = getMissingFieldsForPublish(product);
    if (missing.length > 0) {
      return res.status(400).json({
        mensaje: 'No se puede publicar: falta información requerida.',
        errores: missing
      });
    }

    product.estadoPublicacion = PUBLICATION_STATES.PUBLISHED;
    product.fechaPublicacion = new Date();
    await product.save();

    // Criterio 5: mensaje de confirmación
    return res.status(200).json({ mensaje: 'Producto publicado correctamente', producto: product });
  } catch (error) {
    return handleError(res, error, 'publicar el producto');
  }
};

// ---------------------------------------------------------------------------
// Criterios 3, 4 y 5: publicar TODO el catálogo pendiente de un establecimiento.
// POST /api/catalog/establecimientos/:establecimientoId/publicar
// Todo o nada: si un producto está incompleto no se publica ninguno y se indica cuáles faltan.
// ---------------------------------------------------------------------------
const publishCatalog = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) return unauthorized(res);

    const { establecimientoId } = req.params;
    if (!isValidId(establecimientoId)) {
      return res.status(400).json({ mensaje: 'El identificador del establecimiento no es válido.' });
    }
    if (!(await ownsEstablishment(establecimientoId, userId))) {
      return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });
    }

    const pending = await Product.find({
      establecimientoId,
      activo: true,
      estadoPublicacion: { $in: [PUBLICATION_STATES.DRAFT, PUBLICATION_STATES.APPROVED] }
    }).lean();

    if (pending.length === 0) {
      return res.status(400).json({ mensaje: 'No hay productos pendientes por publicar en este catálogo.' });
    }

    // Criterio 3: validar antes de publicar
    const incompletos = pending
      .map((p) => ({ id: p._id, nombre: p.nombre, errores: getMissingFieldsForPublish(p) }))
      .filter((p) => p.errores.length > 0);

    if (incompletos.length > 0) {
      return res.status(400).json({
        mensaje: `No se puede publicar el catálogo: ${incompletos.length} producto(s) tienen información incompleta.`,
        productosIncompletos: incompletos
      });
    }

    const result = await Product.updateMany(
      { _id: { $in: pending.map((p) => p._id) } },
      { $set: { estadoPublicacion: PUBLICATION_STATES.PUBLISHED, fechaPublicacion: new Date() } }
    );

    // Criterio 5: mensaje de confirmación
    return res.status(200).json({
      mensaje: 'Catálogo publicado correctamente en la mini-tienda',
      productosPublicados: result.modifiedCount ?? pending.length
    });
  } catch (error) {
    return handleError(res, error, 'publicar el catálogo');
  }
};

// ---------------------------------------------------------------------------
// Criterio 6: mostrar los productos publicados en la mini-tienda.
// GET /api/catalog/publico/establecimientos/:establecimientoId/productos
// PÚBLICO a propósito: el cliente no inicia sesión. Solo devuelve lo publicado y activo.
// ---------------------------------------------------------------------------
const listPublishedProducts = async (req, res) => {
  try {
    const { establecimientoId } = req.params;
    if (!isValidId(establecimientoId)) {
      return res.status(400).json({ mensaje: 'El identificador del establecimiento no es válido.' });
    }

    const open = await Establishment.exists({ _id: establecimientoId, activo: true });
    if (!open) return res.status(404).json({ mensaje: 'Establecimiento no encontrado' });

    const filter = {
      establecimientoId,
      activo: true,
      estadoPublicacion: PUBLICATION_STATES.PUBLISHED
    };
    if (typeof req.query.categoria === 'string' && req.query.categoria.trim()) {
      filter.categoria = req.query.categoria.trim();
    }

    // Solo los campos que el cliente necesita ver
    const productos = await Product.find(filter)
      .select('nombre descripcion categoria precio fotos')
      .sort({ nombre: 1 })
      .lean();

    return res.status(200).json({
      mensaje: productos.length === 0 ? 'Este establecimiento aún no tiene productos publicados' : undefined,
      total: productos.length,
      productos
    });
  } catch (error) {
    return handleError(res, error, 'consultar los productos');
  }
};

module.exports = {
  createProduct,
  listOwnProducts,
  getOwnProduct,
  updateProduct,
  publishProduct,
  publishCatalog,
  listPublishedProducts
};