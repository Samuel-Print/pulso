const multer = require('multer');
const { v2: cloudinary } = require('cloudinary');
const { ALLOWED_IMAGE_TYPES, LIMITS } = require('./catalog.constants');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const upload = multer({
  storage: multer.memoryStorage(), // la foto queda en memoria, no en disco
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

const sendToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'pulso/productos', resource_type: 'image' }, (err, result) =>
        err ? reject(err) : resolve(result)
      )
      .end(file.buffer);
  });

const uploadPhotos = (req, res, next) => {
  upload.array('fotos', LIMITS.MAX_PHOTOS)(req, res, async (err) => {
    if (err) {
      let mensaje = 'No se pudieron subir las fotos.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        mensaje = `Cada foto debe pesar máximo ${LIMITS.MAX_PHOTO_BYTES / (1024 * 1024)} MB.`;
      } else if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        mensaje = `Puedes subir máximo ${LIMITS.MAX_PHOTOS} fotos por producto.`;
      } else if (err.code === 'FORMATO_INVALIDO') {
        mensaje = err.message;
      }
      return res.status(400).json({ mensaje, errores: [{ campo: 'fotos', mensaje }] });
    }

    try {
      const files = req.files ?? [];
      const results = await Promise.all(files.map(sendToCloudinary));
      files.forEach((f, i) => {
        f.url = results[i].secure_url;
        f.publicId = results[i].public_id;
      });
      next();
    } catch (e) {
      console.error('Error subiendo a Cloudinary:', e.message);
      res.status(500).json({ mensaje: 'No se pudieron guardar las fotos. Inténtalo de nuevo.' });
    }
  });
};

// Lo que se guarda en Mongo: la URL completa
const toPublicPath = (file) => file.url;

// Saca el public_id de una URL de Cloudinary para poder borrarla
const publicIdFromUrl = (url) => {
  const m = String(url).match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  return m ? m[1] : null;
};

const removeStoredFiles = async (urls = []) =>
  Promise.all(
    urls.map(async (url) => {
      const id = publicIdFromUrl(url);
      if (!id) return; // rutas viejas "/uploads/..." se ignoran
      try { await cloudinary.uploader.destroy(id); } catch { /* ya no existe */ }
    })
  );

const removeUploadedFiles = (files = []) =>
  Promise.all(
    files.map((f) => (f.publicId ? cloudinary.uploader.destroy(f.publicId).catch(() => {}) : null))
  );

module.exports = { uploadPhotos, toPublicPath, removeStoredFiles, removeUploadedFiles };