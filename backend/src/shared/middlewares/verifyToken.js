const jwt = require('jsonwebtoken');

// Middleware para verificar el token JWT
const verifyToken = (req, res, next) => {
  // Obtiene el token del encabezado Authorization
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      mensaje: 'No se proporcionó un token de autenticación'
    });
  }

  const token = authorization.split(' ')[1];

  try {
    // Verifica el token y obtiene sus datos
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;
    next();
  } catch (error) {
    // Si el token es inválido, está vencido o no puede verificarse,
    // devuelve un error 401 y bloquea el acceso
    return res.status(401).json({
      mensaje: 'Token inválido o expirado'
    });
  }
};

module.exports = verifyToken;