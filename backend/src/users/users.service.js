// bcrypt hashes the password (same package used for login)
const bcrypt = require('bcrypt');

// MongoDB user model
const User = require('./user.model');

const {VERSION} = require('../legal/legal.content.js'); // Version of the legal texts that will be stored in the user record

// Hashing rounds: more rounds = more secure but slower. 10 is a good balance
const SALT_ROUNDS = 10;

// Creates an error with the HTTP status code the controller must return (e.g., 409)
const createError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// Registers a user in the database.
// The role is set by the controller based on the route (currently only 'vendedor'); it never comes from the JSON
const register = async (datos, rol) => {
    // Checks whether someone already exists with that email or document number
    const existente = await User.findOne({
        $or: [
            { correo: datos.correo },
            { numeroDocumento: datos.numeroDocumento }
        ]
    }).lean();

    // If the user already exists, return error 409
    if (existente) {
        throw createError(409, 'El correo o numero de documento ya existen.');
    }

    // Hashes the password before storing it
    const contrasenaHash = await bcrypt.hash(datos.contrasena, SALT_ROUNDS);

    // Creates the user field by field: this ignores any extra data from the JSON (role, active status, etc.)
    const user = await User.create({
        nombreCompleto: datos.nombreCompleto,
        tipoDocumento: datos.tipoDocumento,
        numeroDocumento: datos.numeroDocumento,
        correo: datos.correo,
        telefono: datos.telefono,
        contrasenaHash,
        rol,
        aceptoTerminos: true,
        autorizoTratamientoDatos: true,
        fechaConsentimiento: new Date(),
        versionLegal: VERSION
    });

// Returns the user's basic information
return{
    id: user.id,
    nombreCompleto: user.nombreCompleto,
    correo: user.correo,
    rol: user.rol,
    // Criterion 9: registered consents
    consentimientos: {
        aceptoTerminos: user.aceptoTerminos,
        autorizoTratamientoDatos: user.autorizoTratamientoDatos
    }
    };
};

// Returns the information of registered users (HU-04)
const getAccount = async (userId) =>{
    const user = await User.findById(userId).lean();
    if(!user){
        throw createError(404, 'Cuenta no creada');
    }
    if(!user.activo){
        throw createError(403, 'Cuenta inactiva');
    }
    // Only HU-04 data
    return {
        nombreCompleto: user.nombreCompleto,
        tipoDocumento: user.tipoDocumento,
        numeroDocumento: user.numeroDocumento,
        correo: user.correo,
        telefono: user.telefono
    };
};

// Exported for use in users.controller.js
module.exports = { register, getAccount };