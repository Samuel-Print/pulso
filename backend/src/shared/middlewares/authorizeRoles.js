// Role-based access control middleware (RS-04 and RS-08).
// It must be used AFTER verifyToken, because it reads req.user.
//
// Usage: router.post('/', verifyToken, authorizeRoles(ROLES.ADMIN, ROLES.SELLER), controller);
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  // The role travels in the JWT (claim "role"); it is compared in uppercase.
  const role = String(req.user?.role ?? '').toUpperCase();

  if (!allowedRoles.includes(role)) {
    return res.status(403).json({
      mensaje: 'No tienes permisos para realizar esta acción'
    });
  }

  next();
};

module.exports = authorizeRoles;
