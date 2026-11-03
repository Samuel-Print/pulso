// Email
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Document number (5-15 digits)
const DOCUMENTO_REGEX = /^\d{5,15}$/;

// Phone number (7-15 digits)
const TELEFONO_REGEX = /^\d{7,15}$/;

// Password: one lowercase letter, one uppercase letter, one number, and one special character, at least 8 characters
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// bcrypt only uses the first 72 bytes of the password
const PASSWORD_MAX_BYTES = 72; // CHANGE

// Allowed document types
const TIPOS_DOCUMENTOS = ['CC', 'CE', 'TI', 'PASAPORTE', 'NIT'];

// Maximum length of the full name
const NOMBRE_MAX_LENGTH = 100;

// Returns true if the value is not a string or is empty
const esTextoVacio = (valor) => typeof valor !== 'string' || valor.trim() === '';

// Middleware: validates the registration data; if there are errors it answers 400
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

// Fields that each role can edit (ADM-05 and VEN-05)
const CAMPOS_EDITABLES = {
    administrador: ['nombreCompleto', 'telefono'],
    vendedor: ['nombreCompleto', 'correo', 'telefono']
};

// Middleware: validates the data when editing the user's own account (ADM-05 and VEN-05).
// It must be used AFTER verifyToken, because it reads req.user.rol
const validateUpdateAccount = (req, res, next) => {
    const datos = req.body ?? {};
    const permitidos = CAMPOS_EDITABLES[req.user?.rol] ?? [];
    const enviados = Object.keys(datos);

    // Nothing was sent to update
    if (enviados.length === 0) {
        return res.status(400).json({
            mensaje: 'No se enviaron datos para actualizar'
        });
    }

    // The user tried to edit a field their role cannot change (document, password, role...)
    const noPermitidos = enviados.filter((campo) => !permitidos.includes(campo));
    if (noPermitidos.length > 0) {
        return res.status(400).json({
            mensaje: `Estos campos no se pueden editar: ${noPermitidos.join(', ')}`,
            camposEditables: permitidos
        });
    }

    // Errors are collected here, one per field
    const errores = {};

    // Only the fields that were sent are validated
    if (datos.nombreCompleto !== undefined) {
        if (esTextoVacio(datos.nombreCompleto)) {
            errores.nombreCompleto = 'El nombre completo es obligatorio';
        } else if (datos.nombreCompleto.trim().length > NOMBRE_MAX_LENGTH) {
            errores.nombreCompleto = 'El nombre completo es demasiado largo (máximo 100 caracteres)';
        }
    }

    if (datos.correo !== undefined) {
        if (esTextoVacio(datos.correo)) {
            errores.correo = 'El correo es obligatorio';
        } else if (!EMAIL_REGEX.test(datos.correo.trim())) {
            errores.correo = 'El correo no es válido';
        }
    }

    if (datos.telefono !== undefined) {
        if (esTextoVacio(datos.telefono)) {
            errores.telefono = 'El teléfono es obligatorio';
        } else if (!TELEFONO_REGEX.test(datos.telefono.trim())) {
            errores.telefono = 'El teléfono no es válido';
        }
    }

    // If there are errors, answer 400 and stop here
    if (Object.keys(errores).length > 0) {
        return res.status(400).json({
            mensaje: 'Revisa los datos',
            errores
        });
    }

    // Everything is fine: keep only the fields that were sent, already cleaned
    const limpios = {};
    if (datos.nombreCompleto !== undefined) limpios.nombreCompleto = datos.nombreCompleto.trim();
    if (datos.correo !== undefined) limpios.correo = datos.correo.trim().toLowerCase();
    if (datos.telefono !== undefined) limpios.telefono = datos.telefono.trim();
    req.body = limpios;

    next();
};

// Exported to be used in users.routes.js
module.exports = { validateRegister, validateUpdateAccount, PASSWORD_REGEX, PASSWORD_MAX_BYTES };
