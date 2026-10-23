//el service crea el ususario en la base de datos, el controller solo recibe los datos y llama al service
const userService = require('./users.service');

//esta funcion recibe el rol y devuelve un controlador, asi usamos lo mismo para el vendedor y el admin
const crearControlador = (rol) => async (req, res) =>{
    try{
        //llamamos al servicio con los datos validados
        const usuario = await userService.register(req.body, rol);

        //cuenta creada 201
        return res.status(201).json({
            mensaje: 'Cuenta creada correctamente',
            usuario
        });
    }catch(error){
        //error 409, ejemplo: duplicados
        if(error.status === 409){
            return res.status(409).json({
                mensaje: error.message
            });
        }

        //codifo 11000:mongo db rechaza duplicados, por si dos personas se registran al mismo tiempo
        if(error.code === 11000){
            return res.status(409).json({
                mensaje: 'El correo o el numero de documento ya existen'
            })
        }
        console.error('error en el registro:', error);
    return res.status(500).json({
        mensaje: 'Error en el servidor'
    }); 
}
};

//creamos los dos controladores para los roles
module.exports = {
    registerSeller: crearControlador('vendedor'),
    registerAdmin: crearControlador('administrador')
}
