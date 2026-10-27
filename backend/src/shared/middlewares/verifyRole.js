// ('vendedor', 'administrador')
const verifyRole = (...rolesPermitidos) => (req, res, next) => {
  const rol = String(req.user?.rol ?? '').trim().toLowerCase();

  if (!rolesPermitidos.includes(rol)) {
    return res.status(403).json({
      mensaje: 'No tienes permisos para acceder a este recurso'
    });
  }
  next();
};

module.exports = verifyRole;