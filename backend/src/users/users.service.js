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
    return {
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

// Account data returned to the client (HU-04 fields; never the hash or internal fields).
// It is shared by getAccount and updateAccount so both answer with the same shape
const formatearCuenta = (user) => ({
    nombreCompleto: user.nombreCompleto,
    tipoDocumento: user.tipoDocumento,
    numeroDocumento: user.numeroDocumento,
    correo: user.correo,
    telefono: user.telefono
});

// Returns the information of registered users (HU-04)
const getAccount = async (userId) => {
    const user = await User.findById(userId).lean();
    if (!user) {
        throw createError(404, 'Cuenta no creada');
    }
    if (!user.activo) {
        throw createError(403, 'Cuenta inactiva');
    }
    // Only HU-04 data
    return formatearCuenta(user);
};

// Updates the account of the authenticated user (ADM-05 and VEN-05).
// "datos" is already validated and only has the fields that the user's role can edit
const updateAccount = async (id, datos) => {
    // If the email changes, check that no other account already uses it
    if (datos.correo) {
        const repetido = await User.findOne({
            correo: datos.correo,
            _id: { $ne: id }
        }).lean();

        if (repetido) {
            throw createError(409, 'El correo ya está registrado');
        }
    }

    // $set only changes the fields received; { new: true } returns the document after the update.
    // Only enabled accounts can be edited
    const user = await User.findOneAndUpdate(
        { _id: id, activo: true },
        { $set: datos },
        { new: true, runValidators: true }
    ).lean();

    if (!user) {
        throw createError(404, 'Cuenta no encontrada');
    }

    return formatearCuenta(user);
};

// Exported for use in users.controller.js
module.exports = { register, getAccount, updateAccount };