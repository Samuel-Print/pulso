// Email
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Document (5-15 digits)
const DOCUMENTO_REGEX = /^\d{5,15}$/;

// Phone number (7-15 digits)
const TELEFONO_REGEX = /^\d{7,15}$/;

// Password: one lowercase letter, one uppercase letter, one number, and one special character, at least 8 characters
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// bcrypt only uses the first 72 bytes of the password
const PASSWORD_MAX_BYTES = 72; // CHANGE

// Allowed document types
const TIPOS_DOCUMENTOS = ['CC', 'CE', 'TI', 'PASAPORTE', 'NIT'];

// Returns true if the value is not a string or is empty
const esTextoVacio = (valor) => typeof valor !== 'string' || valor.trim() === '';

// Middleware: validates registration data; if there are errors, responds with 400
const validateRegister = (req, res, next) => {
    const {
        nombreCompleto,
        tipoDocumento,
        numeroDocumento,
        correo,
        telefono,
        contrasena,
        aceptoTerminos,
        autorizoTratamientoDatos
    } = req.body ?? {};

    // Errors are collected here, one per field
    const errores = {};

    // All fields are required
    if (esTextoVacio(nombreCompleto)) {
        errores.nombreCompleto = 'El nombre completo es obligatorio';
    }

    if (esTextoVacio(tipoDocumento)) {
        errores.tipoDocumento = 'El tipo de documento es obligatorio';
    } else if (!TIPOS_DOCUMENTOS.includes(tipoDocumento.trim().toUpperCase())) {
        errores.tipoDocumento = 'El tipo de documento no es válido';
    }

    if (esTextoVacio(numeroDocumento)) {
        errores.numeroDocumento = 'El número de documento es obligatorio';
    } else if (!DOCUMENTO_REGEX.test(numeroDocumento.trim())) { // CHANGE: trim
        errores.numeroDocumento = 'El número de documento no es válido';
    }

    if (esTextoVacio(correo)) {
        errores.correo = 'El correo es obligatorio';
    } else if (!EMAIL_REGEX.test(correo.trim())) { // CHANGE: trim
        errores.correo = 'El correo no es válido';
    }

    if (esTextoVacio(telefono)) {
        errores.telefono = 'El teléfono es obligatorio';
    } else if (!TELEFONO_REGEX.test(telefono.trim())) {
        errores.telefono = 'El teléfono no es válido';
    }

    if (typeof contrasena !== 'string' || contrasena === '') {
        errores.contrasena = 'La contraseña es obligatoria';
    } else if (Buffer.byteLength(contrasena, 'utf8') > PASSWORD_MAX_BYTES) { // CHANGE
        errores.contrasena = 'La contraseña es demasiado larga (máximo 72 caracteres)';
    } else if (!PASSWORD_REGEX.test(contrasena)) {
        errores.contrasena = 'La contraseña no es válida. Debe tener al menos 8 caracteres, una letra mayúscula, una letra minúscula, un número y un carácter especial';
    }

    // They must be exactly true (boolean), not "true" or 1
    if (aceptoTerminos !== true) {
        errores.aceptoTerminos = 'Debes aceptar los términos y condiciones';
    }

    if (autorizoTratamientoDatos !== true) {
        errores.autorizoTratamientoDatos = 'Debes autorizar el tratamiento de tus datos personales';
    }

    // If there are errors, respond with 400 and stop here
    if (Object.keys(errores).length > 0) {
        return res.status(400).json({
            mensaje: 'Revisa los datos',
            errores
        });
    }

    // Everything is valid: clean the data before saving it
    req.body.nombreCompleto = nombreCompleto.trim();
    req.body.tipoDocumento = tipoDocumento.trim().toUpperCase();
    req.body.numeroDocumento = numeroDocumento.trim();
    req.body.correo = correo.trim().toLowerCase();
    req.body.telefono = telefono.trim();

    next();
};

// Exported for use in users.routes.js
module.exports = { validateRegister };