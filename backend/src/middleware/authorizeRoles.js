const { AppError } = require("../errors/AppError");

function authorizeRoles(...allowedRoles) {
  return function requireRole(request, _response, next) {
    if (!request.user) {
      next(new AppError(401, "Authentication required", "AUTHENTICATION_REQUIRED"));
      return;
    }

    if (!allowedRoles.includes(request.user.role)) {
      next(new AppError(403, "You do not have permission to access this resource", "FORBIDDEN"));
      return;
    }

    next();
  };
}

module.exports = { authorizeRoles };
