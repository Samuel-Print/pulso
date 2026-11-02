// The service creates the user in the database; the controller only receives the request and sends the response.
const userService = require('./users.service');

// Receives a role and returns a controller, allowing it to be reused for different roles.
const crearControlador = (rol) => async (req, res) => {
    try {
        // Calls the service with the already validated data.
        const usuario = await userService.register(req.body, rol);

        // Account created successfully: 201.
        return res.status(201).json({
            mensaje: 'Cuenta creada correctamente. Terminos y tratamiento de datos aceptados.',
            usuario
        });
    } catch (error) {
        // Service error 409: duplicate email or document number.
        if (error.status === 409) {
            return res.status(409).json({
                mensaje: error.message
            });
        }

        // Error code 11000: MongoDB rejected a duplicate entry (in case two users register simultaneously).
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El correo o el numero de documento ya existen'
            });
        }

        // Unexpected error: details are only displayed in the console.
        console.error('Error en el registro:', error);
        return res.status(500).json({
            mensaje: 'Error en el servidor'
        });
    }
};

// GET /api/users/me: retrieves the authenticated user's account details.
const getMyAccount = async (req, res)=> {
    try{
        // req.user is populated with the authenticated user's ID from the token.
        const cuenta = await userService.getAccount(req.user.id);
        return res.status(200).json({cuenta});
    }
    catch(error){
        if(error.status === 404){
            return res.status(404).json({mensaje: error.message});
        }
        console.error('Error al consultar la cuenta:', error);
        return res.status(500).json({mensaje: 'Error en el servidor'});
    }
};

// Only seller registration is available: administrators cannot be created through the API.
module.exports = {
    registerSeller: crearControlador('vendedor'),
    getMyAccount
};