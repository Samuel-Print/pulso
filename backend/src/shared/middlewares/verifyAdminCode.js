//modulo de node para comparar 
const crypto = require('node:crypto');

//middleware para verificar codigo con el .env, si no coincide devuelve un error
const verifyAdminCode = (req,res,next) => {
    const esperado = process.env.ADMIN_REGISTRATION_CODE; //codigo real (.env)
    const recibido = req.headers['x-admin-code'] ?? ''; //el que envia quien llama

    //si olvidaron el env, es un error de servidor
    if(!esperado){
        return res.status(500).json({
            mensaje: 'registro de administrador no configurado'
        })
    }

    //buffer revisa byte por byte, evita que alguien pueda adivinar el codigo por timing attack
    const a = Buffer.from(String(recibido || ''));
    const b = Buffer.from(String(esperado || ''));

    //timingSafeEqual compara el tiempo para que nadie pueda adivinar el codigo dependiendo del tiempo de respuesta,
    //esto exige longitudes iguales , por eso se revisa a.lenght !== b.lenght 
    if(a.length !== b.length || !crypto.timingSafeEqual(a,b)){
        return res.status(403).json({
            mensaje: 'codigo de administrador incorrecto'
        });
    }
    next();
};

//se exporta para usarlo en users.routes
module.exports = verifyAdminCode;