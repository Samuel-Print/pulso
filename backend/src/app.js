const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

// Importar el middleware para verificar el JWT
const verifyToken = require('./shared/middlewares/verifyToken');

// Importar datos de ejemplo
const establishmentRoutes = require('./establishments/establishments.routes');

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

// Ruta 
app.use('/api/establishments', establishmentRoutes);

module.exports = app;