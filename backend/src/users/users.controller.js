// El service crea el usuario en la base de datos; el controller solo recibe y responde
const userService = require('./users.service');

// Recibe un rol y devuelve un controlador, así se puede reutilizar para varios roles
const crearControlador = (rol) => async (req, res) => {
    try {
        // Llama al servicio con los datos ya validados
        const usuario = await userService.register(req.body, rol);

        // Cuenta creada: 201
        return res.status(201).json({
            mensaje: 'Cuenta creada correctamente. Terminos y tratamiento de datos aceptados.',
            usuario
        });
    } catch (error) {
        // Error 409 del servicio: correo o documento repetido
        if (error.status === 409) {
            return res.status(409).json({
                mensaje: error.message
            });
        }

        // Código 11000: MongoDB rechazó un duplicado (por si dos personas se registran a la vez)
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El correo o el numero de documento ya existen'
            });
        }

        // Error inesperado: el detalle solo se ve en la consola
        console.error('Error en el registro:', error);
        return res.status(500).json({
            mensaje: 'Error en el servidor'
        });
    }
};

// Solo existe el registro de vendedor: los administradores no se crean por la API
module.exports = {
    registerSeller: crearControlador('vendedor'),
}
