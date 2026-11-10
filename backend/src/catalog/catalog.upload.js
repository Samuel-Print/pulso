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

// backend/uploads/productos (the uploads/ folder already exists in the project)
const UPLOAD_DIR = path.join(__dirname, '..', '..', UPLOAD_SUBDIR);
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Random name: the name sent by the client is never used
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

// Middleware: receives up to 5 photos in the "fotos" field and translates multer errors
// into the same { mensaje, errores } format used by the rest of the API.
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

// Public path saved in the database for a newly uploaded file
const toPublicPath = (file) => `${PUBLIC_PHOTO_PREFIX}${file.filename}`;

// Deletes from disk files that are no longer needed (failed validation, removed photo, etc.).
// It only deletes inside UPLOAD_DIR: a manipulated path cannot escape that folder.
const removeStoredFiles = async (publicPaths = []) => {
  await Promise.all(
    publicPaths.map(async (publicPath) => {
      const name = path.basename(String(publicPath));
      const full = path.join(UPLOAD_DIR, name);
      if (path.dirname(full) !== UPLOAD_DIR) return;
      try {
        await fs.promises.unlink(full);
      } catch {
        // if it no longer exists, nothing happens
      }
    })
  );
};

const removeUploadedFiles = (files = []) => removeStoredFiles(files.map(toPublicPath));

module.exports = { uploadPhotos, toPublicPath, removeStoredFiles, removeUploadedFiles, UPLOAD_DIR };