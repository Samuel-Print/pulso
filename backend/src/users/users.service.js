// bcrypt encrypts the password (same package used by the login)
const bcrypt = require('bcrypt');

// MongoDB users model
const User = require('./user.model');

// Encryption rounds: more rounds = more secure but slower. 10 is a good balance
const SALT_ROUNDS = 10;

// Creates an error with the HTTP code the controller must return (for example 409)
const createError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// Registers a user in the database.
// The role is set by the controller according to the route (today only 'vendedor'); it never comes from the JSON
const register = async (datos, rol) => {
    // Look for an existing user with the same email or document number
    const existente = await User.findOne({
        $or: [
            { correo: datos.correo },
            { numeroDocumento: datos.numeroDocumento }
        ]
    }).lean();

    // If it already exists, error 409
    if (existente) {
        throw createError(409, 'El correo o numero de documento ya existen.');
    }

    // Encrypt the password before saving it
    const contrasenaHash = await bcrypt.hash(datos.contrasena, SALT_ROUNDS);

    // Build the user field by field: any extra data in the JSON (rol, activo...) is ignored
    const user = await User.create({
        nombreCompleto: datos.nombreCompleto,
        tipoDocumento: datos.tipoDocumento,
        numeroDocumento: datos.numeroDocumento,
        correo: datos.correo,
        telefono: datos.telefono,
        contrasenaHash,
        rol,
        aceptoTerminos: true,
        autorizoTratamientoDatos: true
    });

    // Return only the basic user data
    return {
        id: user.id,
        nombreCompleto: user.nombreCompleto,
        correo: user.correo,
        rol: user.rol
    };
};

// Account data returned to the client (never the hash or internal fields)
const formatearCuenta = (user) => ({
    id: user._id,
    nombreCompleto: user.nombreCompleto,
    tipoDocumento: user.tipoDocumento,
    numeroDocumento: user.numeroDocumento,
    correo: user.correo,
    telefono: user.telefono,
    rol: user.rol
});

// Returns the account data of the authenticated user
const getAccount = async (id) => {
    // Only enabled accounts can be found
    const user = await User.findOne({ _id: id, activo: true }).lean();

    if (!user) {
        throw createError(404, 'Cuenta no encontrada');
    }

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

    // $set only changes the fields received; { new: true } returns the document after the update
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

// Exported to be used in users.controller.js
module.exports = { register, getAccount, updateAccount };