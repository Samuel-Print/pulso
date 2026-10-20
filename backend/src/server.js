require('dotenv').config();

const app = require('./app');
const conectarDB = require('./shared/config/db');

const PORT = process.env.PORT || 3000;

const iniciarServidor = async () => {
  try {
    // Primero la base de datos; el servidor solo arranca si la conexión funciona
    await conectarDB();

    app.listen(PORT, () => {
      console.log(
        `Servidor de PULSO ejecutándose en http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error('No se pudo conectar a MongoDB:', error.message);
    process.exit(1);
  }
};

iniciarServidor();