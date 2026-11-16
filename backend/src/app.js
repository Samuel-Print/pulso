const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

// Importar el middleware para verificar el JWT
const verifyToken = require('./shared/middlewares/verifyToken');

// Ruta pública: esta parte no requiere autenticación
app.get('/', (req, res) => {
  res.json({
    mensaje: 'API de PULSO funcionando correctamente'
  });
});

// Ruta pública de diagnóstico: comprueba la conexión con MongoDB
app.get('/api/salud', async (req, res) => {
  const estados = ['desconectado', 'conectado', 'conectando', 'desconectando'];

  try {
    const categorias = await mongoose.connection
      .collection('categorias')
      .countDocuments();

    res.json({
      api: 'ok',
      baseDeDatos: estados[mongoose.connection.readyState],
      nombre: mongoose.connection.name,
      categorias
    });
  } catch (error) {
    res.status(500).json({
      api: 'ok',
      baseDeDatos: estados[mongoose.connection.readyState],
      error: 'No se pudo consultar la base de datos'
    });
  }
});

// Ruta protegida: requiere un JWT válido
app.get('/api/protegida', verifyToken, (req, res) => {
  res.json({
    mensaje: 'Acceso autorizado',
    usuario: req.user
  });
});

// HU-06 and ADM-18: establishment routes (register, list own, view own)
const establishmentRoutes = require('./establishments/establishment.routes');
app.use('/api/establishments', establishmentRoutes);
// Previous path used by ADM-18 (/api/establecimientos/propios), kept so existing callers do not break
app.use('/api/establecimientos', establishmentRoutes);
// Disable and enable establishments (vendor and administrator)
app.use('/api/establishments', require('./establishments/establishment.status.routes'));

// HU-11 (ADM-11 / VEN-12): manual catalog. Photos of the products are served from /uploads
app.use(
  '/uploads',
  express.static(path.join(__dirname, '..', 'uploads'), {
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff')
  })
);
app.use('/api/catalog', require('./catalog/catalog.routes'));

// If the request body is not valid JSON, answer 400 with a clear message
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      mensaje: 'El cuerpo de la solicitud no es un JSON válido. Revisa el formato e inténtalo de nuevo.'
    });
  }
  next(err);
});
// Rutas de autenticación
app.use('/api/auth', require('./auth/auth.routes'));

//Rutas de usuarios
app.use('/api/users', require('./users/users.routes'));

//textos legales (terminos y politicas)
app.use('/api/legal', require('./legal/legal.routes'));
// Paths to disable and enable administrator accounts
app.use('/api/users', require('./users/account.status.routes'));

// Statistics of the registered establishments (administrator only)
app.use('/api/statistics', require('./statistics/statistics.routes'));

module.exports = app;