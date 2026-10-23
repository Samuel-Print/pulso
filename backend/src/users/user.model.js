const mongoose = require('mongoose'); // Importa la librería de MongoDB para Node.js

// Plantilla (schema) que define cómo se guarda un usuario en MongoDB
const userSchema = new mongoose.Schema(
  {
    // Datos personales
    nombreCompleto: { type: String, required: true, trim: true },
    tipoDocumento: { type: String, required: true, trim: true },
    // Texto y no número, para no perder ceros al inicio
    numeroDocumento: { type: String, required: true, trim: true },

    // Correo: es el usuario del login, por eso es único y se guarda en minúscula
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    telefono: { type: String, required: true, trim: true },

    // Contraseña cifrada con bcrypt (nunca en texto plano).
    // select: false evita que se devuelva en las consultas por defecto
    contrasenaHash: { type: String, required: true, select: false },

    // Rol del usuario: define a qué funciones puede acceder
    rol: { type: String, enum: ['administrador', 'vendedor'], required: true },

    // Permite deshabilitar una cuenta sin borrarla
    activo: { type: Boolean, default: true },

    // Consentimientos pedidos en el registro
    aceptoTerminos: { type: Boolean, default: false },
   autorizoTratamientoDatos: { type: Boolean, default: false }
  },
  {
    // Agrega automáticamente createdAt y updatedAt
    timestamps: true,
    // Nombre exacto de la colección en MongoDB Atlas
    collection: 'usuarios'
  }
);

// Modelo que usarán el login, el registro y la gestión de cuentas
module.exports = mongoose.model('User', userSchema);