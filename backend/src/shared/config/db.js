if (process.env.USAR_DNS_PUBLICO === 'true') {
  require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
}

const mongoose = require('mongoose');

// Conecta el backend con la base de datos "pulso" en MongoDB Atlas
const conectarDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('Falta la variable MONGODB_URI en el archivo .env');
  }

  // Esta parte muestra el mensaje en caso de que la conexion se pierda o haya un error
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB desconectado');
  });
  mongoose.connection.on('error', (error) => {
    console.error('Error de MongoDB:', error.message);
  });

  await mongoose.connect(uri, {
    // Garantiza usar la base "pulso"
    dbName: 'pulso',
    // En vez de esperrar espera 10s antes de dar el eror de la conexion
    serverSelectionTimeoutMS: 10000,
    // pulso_setup.js; Mongoose no debe recrearlos ni modificarlos.
    autoIndex: false,
    autoCreate: false
  });

  console.log(`MongoDB conectado a la base "${mongoose.connection.name}"`);
};

module.exports = conectarDB;

