const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());

// Importar el middleware para verificar el JWT
const verifyToken = require('./shared/middlewares/verifyToken');

// Ruta pública: no requiere autenticación
app.get('/', (req, res) => {
  res.json({
    mensaje: 'API de PULSO funcionando correctamente'
  });
});

// Ruta protegida: requiere un JWT válido
app.get('/api/protegida', verifyToken, (req, res) => {
  res.json({
    mensaje: 'Acceso autorizado',
    usuario: req.user
  });
});

module.exports = app;