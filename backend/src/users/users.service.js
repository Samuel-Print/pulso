// bcrypt cifra la contraseña (mismo paquete del login)
const bcrypt = require('bcrypt');

// Modelo de usuarios de MongoDB
const User = require('./user.model');

const {VERSION} = require('../legal/legal.content.js'); //version de los textos legales que se guardara en el usuario

// Rondas de cifrado: más rondas = más seguro pero más lento. 10 es un buen equilibrio
const SALT_ROUNDS = 10;

// Crea un error con el código HTTP que el controlador debe devolver (por ejemplo 409)
const createError = (status, message) => {
    const error = new Error(message);
    error.status = status;
    return error;
};

// Registra un usuario en la base de datos.
// El rol lo fija el controlador según la ruta (hoy solo 'vendedor'); nunca viene del JSON
const register = async (datos, rol) => {
    // Busca si ya existe alguien con ese correo o ese número de documento
    const existente = await User.findOne({
        $or: [
            { correo: datos.correo },
            { numeroDocumento: datos.numeroDocumento }
        ]
    }).lean();

    // Si ya existe, error 409
    if (existente) {
        throw createError(409, 'El correo o numero de documento ya existen.');
    }

    // Cifra la contraseña antes de guardarla
    const contrasenaHash = await bcrypt.hash(datos.contrasena, SALT_ROUNDS);

    // Crea el usuario campo por campo: así se ignora cualquier dato extra del JSON (rol, activo...)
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

//devolvemos datos basicos del ususario
return{
    id: user.id,
    nombreCompleto: user.nombreCompleto,
    correo: user.correo,
    rol: user.rol,
    //criterio 9 consentimientos registrados
    consentimientos: {
        aceptoTerminos: user.aceptoTerminos,
        autorizoTratamientoDatos: user.autorizoTratamientoDatos
    }
    };
};

// Se exporta para usarlo en users.controller.js
module.exports = { register };