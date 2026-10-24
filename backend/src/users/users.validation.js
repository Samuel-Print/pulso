// Correo
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Documento (5-15 dígitos)
const DOCUMENTO_REGEX = /^\d{5,15}$/;

// Teléfono (7-15 dígitos)
const TELEFONO_REGEX = /^\d{7,15}$/;

//contraseña, una letra minuscula, una mayuscula, un numero y un caracter especial, minimo 8 carac
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// bcrypt solo usa los primeros 72 bytes de la contraseña
const PASSWORD_MAX_BYTES = 72; // CAMBIO

// Tipos de documento permitidos
const TIPOS_DOCUMENTOS = ['CC', 'CE', 'TI', 'PASAPORTE', 'NIT'];

// Devuelve true si el valor no es texto o está vacío
const esTextoVacio = (valor) => typeof valor !== 'string' || valor.trim() === '';

// Middleware: valida los datos del registro; si hay errores responde 400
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

    // Aquí se acumulan los errores, uno por campo
    const errores = {};

    // Todos los campos son obligatorios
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
    } else if (!DOCUMENTO_REGEX.test(numeroDocumento.trim())) { // CAMBIO: trim
        errores.numeroDocumento = 'El número de documento no es válido';
    }

    if (esTextoVacio(correo)) {
        errores.correo = 'El correo es obligatorio';
    } else if (!EMAIL_REGEX.test(correo.trim())) { // CAMBIO: trim
        errores.correo = 'El correo no es válido';
    }

    if (esTextoVacio(telefono)) {
        errores.telefono = 'El teléfono es obligatorio';
    } else if (!TELEFONO_REGEX.test(telefono.trim())) {
        errores.telefono = 'El teléfono no es válido';
    }

    if (typeof contrasena !== 'string' || contrasena === '') {
        errores.contrasena = 'La contraseña es obligatoria';
    } else if (Buffer.byteLength(contrasena, 'utf8') > PASSWORD_MAX_BYTES) { // CAMBIO
        errores.contrasena = 'La contraseña es demasiado larga (máximo 72 caracteres)';
    } else if (!PASSWORD_REGEX.test(contrasena)) {
        errores.contrasena = 'La contraseña no es válida. Debe tener al menos 8 caracteres, una letra mayúscula, una letra minúscula, un número y un carácter especial';
    }

    // Deben ser exactamente true (booleano), no "true" ni 1
    if (aceptoTerminos !== true) {
        errores.aceptoTerminos = 'Debes aceptar los términos y condiciones';
    }

    if (autorizoTratamientoDatos !== true) {
        errores.autorizoTratamientoDatos = 'Debes autorizar el tratamiento de tus datos personales';
    }

    // Si hay errores, responde 400 y corta aquí
    if (Object.keys(errores).length > 0) {
        return res.status(400).json({
            mensaje: 'Revisa los datos',
            errores
        });
    }

    // Todo bien: deja los datos limpios para guardarlos
    req.body.nombreCompleto = nombreCompleto.trim();
    req.body.tipoDocumento = tipoDocumento.trim().toUpperCase();
    req.body.numeroDocumento = numeroDocumento.trim();
    req.body.correo = correo.trim().toLowerCase();
    req.body.telefono = telefono.trim();

    next();
};

// Se exporta para usarlo en users.routes.js
module.exports = { validateRegister };