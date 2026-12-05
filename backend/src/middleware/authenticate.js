const jwt = require("jsonwebtoken");
const { env } = require("../config/env");
const { prisma } = require("../config/prisma");
const { AppError } = require("../errors/AppError");

async function authenticate(request, _response, next) {
  try {
    const authorization = request.headers.authorization;

    if (!authorization || !/^Bearer\s+\S+$/.test(authorization)) {
      throw new AppError(401, "Authentication required", "AUTHENTICATION_REQUIRED");
    }

    const token = authorization.slice(7).trim();
    let payload;

    try {
      payload = jwt.verify(token, env.JWT_SECRET, {
        algorithms: ["HS256"],
        issuer: env.JWT_ISSUER,
        audience: env.JWT_AUDIENCE,
      });
    } catch {
      throw new AppError(401, "Invalid or expired token", "INVALID_TOKEN");
    }

    if (
      typeof payload.sub !== "string" ||
      payload.sub.length === 0 ||
      typeof payload.role !== "string" ||
      !["ADMIN", "HR", "CANDIDATE"].includes(payload.role)
    ) {
      throw new AppError(401, "Invalid token claims", "INVALID_TOKEN_CLAIMS");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true, organizationId: true, createdAt: true },
    });

    if (!user) {
      throw new AppError(401, "Authentication required", "USER_NOT_FOUND");
    }

    if (user.role !== payload.role) {
      throw new AppError(401, "Invalid token claims", "INVALID_TOKEN_CLAIMS");
    }

    request.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { authenticate };
