//correo
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

//documento (5-15 digitos)
const DOCUMENTO_REGEX = /^\d{5,15}$/;

//telefono (7-15 digitos)
const TELEFONO_REGEX = /^\d{7,15}$/;

//contraseña, una letra minuscula, una mayuscula, un numero y un caracter especial, minimo 8 carac
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

//tipos de documentos
const TIPOS_DOCUMENTOS = ["CC", "CE", "TI", "PASAPORTE", "NIT"];

const esTextoVacio = (valor) => typeof valor !== 'string' || valor.trim() === '';


//middelware para validar datos, si no, devuelve un error 400
const validateRegister = (req, res, next)=> {
    const{
        nombreCompleto,
        tipoDocumento,
        numeroDocumento,
        correo,
        telefono,
        contrasena,
        aceptoTerminos,
        autorizoTratamientoDatos
    } = req.body ?? {};

//errores encontrados
const errores = {};


//todos los campos son obligatorios
if(esTextoVacio(nombreCompleto)){
    errores.nombreCompleto = 'El nombre completo es obligatorio'
}

if(esTextoVacio(tipoDocumento)){
    errores.tipoDocumento = 'El tipo de documento es obligatorio'
}else if(!TIPOS_DOCUMENTOS.includes(tipoDocumento.trim().toUpperCase())){
    errores.tipoDocumento = 'El tipo de documento no es válido'
}   

if(esTextoVacio(numeroDocumento)){
    errores.numeroDocumento = 'El número de documento es obligatorio'
}else if(!DOCUMENTO_REGEX.test(numeroDocumento)){
    errores.numeroDocumento = 'El número de documento no es válido'
}

if(esTextoVacio(correo)){
    errores.correo = 'El correo es obligatorio'
}else if(!EMAIL_REGEX.test(correo)){
    errores.correo = 'El correo no es válido'
}

if(esTextoVacio(telefono)){
    errores.telefono = 'El teléfono es obligatorio'
}else if(!TELEFONO_REGEX.test(telefono.trim())){
    errores.telefono = 'El teléfono no es válido'
}

if(typeof contrasena !== 'string' || contrasena === ''){
    errores.contrasena = 'La contraseña es obligatoria'
}else if(!PASSWORD_REGEX.test(contrasena)){
    errores.contrasena = 'La contraseña no es válida. Debe tener al menos 8 caracteres, una letra mayúscula, una letra minúscula, un número y un caracter especial'
}

// Deben ser exactamente true (boolean), no "true" ni 1
if (aceptoTerminos !== true) {
    errores.aceptoTerminos = 'Debes aceptar los términos y condiciones';
}

if (autorizoTratamientoDatos !== true) {
    errores.autorizoTratamientoDatos = 'Debes autorizar el tratamiento de tus datos personales';
}

//si hay un error, devuelve un 400 y corta
if(Object.keys(errores).length > 0){
    return res.status(400).json({
        mensaje: 'Revisa los datos',
        errores
    })
}

//si todo esta ok, deja los datos limpios para que se guarden bien
  req.body.nombreCompleto = nombreCompleto.trim();
  req.body.tipoDocumento = tipoDocumento.trim().toUpperCase();
  req.body.numeroDocumento = numeroDocumento.trim();
  req.body.correo = correo.trim().toLowerCase();
  req.body.telefono = telefono.trim();

  next();
}

//se exporta para usarlo en routes
module.exports = {validateRegister};