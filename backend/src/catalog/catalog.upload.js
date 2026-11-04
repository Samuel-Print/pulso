const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const multer = require('multer');
const {
  ALLOWED_IMAGE_TYPES,
  LIMITS,
  UPLOAD_SUBDIR,
  PUBLIC_PHOTO_PREFIX
} = require('./catalog.constants');

// backend/uploads/productos (la carpeta uploads/ ya existe en el proyecto)
const UPLOAD_DIR = path.join(__dirname, '..', '..', UPLOAD_SUBDIR);
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Nombre aleatorio: nunca se usa el nombre que manda el cliente
  filename: (req, file, cb) => {
    const ext = ALLOWED_IMAGE_TYPES[file.mimetype];
    cb(null, `${crypto.randomUUID()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: LIMITS.MAX_PHOTO_BYTES, files: LIMITS.MAX_PHOTOS },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
      const error = new Error('Solo se permiten fotos JPG, PNG o WEBP.');
      error.code = 'FORMATO_INVALIDO';
      return cb(error);
    }
    cb(null, true);
  }
});

// Middleware: recibe hasta 5 fotos en el campo "fotos" y traduce los errores de multer
// al mismo formato { mensaje, errores } que usa el resto de la API.
const uploadPhotos = (req, res, next) => {
  upload.array('fotos', LIMITS.MAX_PHOTOS)(req, res, (err) => {
    if (!err) return next();

    let mensaje = 'No se pudieron subir las fotos.';
    if (err.code === 'LIMIT_FILE_SIZE') {
      mensaje = `Cada foto debe pesar máximo ${LIMITS.MAX_PHOTO_BYTES / (1024 * 1024)} MB.`;
    } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      mensaje = `Puedes subir máximo ${LIMITS.MAX_PHOTOS} fotos por producto.`;
    } else if (err.code === 'FORMATO_INVALIDO') {
      mensaje = err.message;
    } else {
      console.error('Error uploading product photos:', err.message);
    }
    return res.status(400).json({ mensaje, errores: [{ campo: 'fotos', mensaje }] });
  });
};

// Ruta pública guardada en la base de datos para un archivo recién subido
const toPublicPath = (file) => `${PUBLIC_PHOTO_PREFIX}${file.filename}`;

// Borra del disco archivos que ya no sirven (validación fallida, foto eliminada, etc.).
// Solo borra dentro de UPLOAD_DIR: una ruta manipulada no puede salir de esa carpeta.
const removeStoredFiles = async (publicPaths = []) => {
  await Promise.all(
    publicPaths.map(async (publicPath) => {
      const name = path.basename(String(publicPath));
      const full = path.join(UPLOAD_DIR, name);
      if (path.dirname(full) !== UPLOAD_DIR) return;
      try {
        await fs.promises.unlink(full);
      } catch {
        // si ya no existe, no pasa nada
      }
    })
  );
};

const removeUploadedFiles = (files = []) => removeStoredFiles(files.map(toPublicPath));

module.exports = { uploadPhotos, toPublicPath, removeStoredFiles, removeUploadedFiles, UPLOAD_DIR };