// The service works with the database; the controller only receives the request and answers
const userService = require('./users.service');

// Receives a role and returns a controller, so it can be reused for several roles
const crearControlador = (rol) => async (req, res) => {
    try {
        // Call the service with the already validated data
        const usuario = await userService.register(req.body, rol);

        // Account created: 201
        return res.status(201).json({
            mensaje: 'Cuenta creada correctamente. Terminos y tratamiento de datos aceptados.',
            usuario
        });
    } catch (error) {
        // Error 409 from the service: repeated email or document number
        if (error.status === 409) {
            return res.status(409).json({
                mensaje: error.message
            });
        }

        // Code 11000: MongoDB rejected a duplicate (in case two people register at the same time)
        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El correo o el numero de documento ya existen'
            });
        }

        // Unexpected error: the detail is only shown in the console
        console.error('Error en el registro:', error);
        return res.status(500).json({
            mensaje: 'Error en el servidor'
        });
    }
};

// Answers according to the type of error (expected ones carry a status; the rest is a 500)
const responderError = (res, error, contexto) => {
    if (error.status) {
        return res.status(error.status).json({ mensaje: error.message });
    }

    // Code 11000: MongoDB rejected a duplicate (two people with the same email at the same time)
    if (error.code === 11000) {
        return res.status(409).json({ mensaje: 'El correo ya está registrado' });
    }

    // Unexpected error: the detail is only shown in the console
    console.error(`Error en ${contexto}:`, error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
};

// GET /api/users/me: data of the authenticated user's own account
const getMyAccount = async (req, res) => {
    try {
        // req.user carries the id from the token, never from the URL
        const cuenta = await userService.getAccount(req.user.id);
        return res.status(200).json({ cuenta });
    } catch (error) {
        return responderError(res, error, 'la consulta de cuenta');
    }
};

// PATCH /api/users/me: edits the user's own account (ADM-05 and VEN-05).
// The id comes from the token, so a user can only edit their own account
const updateMyAccount = async (req, res) => {
    try {
        const cuenta = await userService.updateAccount(req.user.id, req.body);

        // Confirmation message required by the acceptance criteria
        return res.status(200).json({
            mensaje: 'Los datos de tu cuenta se actualizaron correctamente',
            cuenta
        });
    } catch (error) {
        return responderError(res, error, 'la edición de cuenta');
    }
};

// Only seller registration is available: administrators cannot be created through the API
module.exports = {
    registerSeller: crearControlador('vendedor'),
    getMyAccount,
    updateMyAccount
};