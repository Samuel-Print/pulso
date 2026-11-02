// Import the service, which does the actual login work
const authService = require('./auth.service');

// Runs when a POST arrives at /api/auth/login (already validated by validateLogin)
// req = the request (carries email and password), res = the response we send
const login = async (req, res) => {
  try {
    // Call the service and wait for the result (token and user data)
    const result = await authService.login(req.body);

    // Successful login: answer 200 with the token and the user data
    return res.status(200).json(result);
  } catch (error) {
    // Expected error: it carries a code (401 wrong credentials, 403 disabled account)
    if (error.status) {
      return res.status(error.status).json({ mensaje: error.message });
    }

    // Unexpected error: the detail is only shown in the console, not to the user
    console.error('Error en el login:', error);
    return res.status(500).json({ mensaje: 'Error interno del servidor' });
  }
};

// Exported to be used in auth.routes.js
module.exports = { login };