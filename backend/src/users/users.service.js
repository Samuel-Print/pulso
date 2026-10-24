//bcrypt cifra la contraseña, mismo paquete de kev
const bcrypt = require('bcrypt');

//model de kev, usuarios de mongodb
const User = require('./user.model');

//el cifrado numero 10 es el mas alto, mas alto mas seguro, pero mas lento. 10 es un buen equilibrio
const SALT_ROUNDS = 10;

//Se crea un error 409 HTTP 
const createError = (status,message) =>{
    const error = new Error(message);
    error.status = status;
    return error;
};

//registramos un usuario en la db, el rol se define segun la ruta, si es /admin se registra como administrador, si es /vendedor se registra como vendedor
const register = async(datos, rol) =>{
    //buscamos si ya hay alguien con ese correo
    const existente = await User.findOne({
        $or:[
            {correo: datos.correo},
            {numeroDocumento: datos.numeroDocumento}
        ]
    }).lean();

    //si ya existe aparece error 409
    if(existente){
        throw createError(409, 'El correo o numero de documento ya existen.');
    }

//ciframos la contraseña
const contrasenaHash = await bcrypt.hash(datos.contrasena, SALT_ROUNDS);

//creamos el documento en mongo db - mismos campos del modelo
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

//devolvemos datos basicos del ususario
return{
    id: user.id,
    nombreCompleto: user.nombreCompleto,
    correo: user.correo,
    rol: user.rol
};
};

//exportamos para usar en controller
module.exports = {register};

