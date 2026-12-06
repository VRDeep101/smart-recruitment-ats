const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { env } = require("./config/env");
const authRoutes = require("./routes/authRoutes");
const candidateRoutes = require("./routes/candidateRoutes");
const interviewRoutes = require("./routes/interviewRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const { errorHandler } = require("./errors/errorHandler");
const { AppError } = require("./errors/AppError");
const { prisma } = require("./config/prisma");

const app = express();

app.disable("x-powered-by");
if (env.TRUST_PROXY > 0) {
  app.set("trust proxy", env.TRUST_PROXY);
}

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        ...(env.NODE_ENV === "production" ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    referrerPolicy: { policy: "no-referrer" },
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      if (env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, "Origin is not allowed", "CORS_FORBIDDEN"));
    },
    credentials: true,
    methods: env.corsMethods,
    allowedHeaders: env.corsAllowedHeaders,
    optionsSuccessStatus: 204,
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/health", async (request, response) => {
  const timestamp = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;
    response.status(200).json({
      status: "healthy",
      database: "connected",
      timestamp,
    });
  } catch {
    response.status(503).json({
      status: "unhealthy",
      database: "unavailable",
      timestamp,
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/candidate", candidateRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/applications", applicationRoutes);

app.use((_request, _response, next) => {
  next(new AppError(404, "Route not found", "NOT_FOUND"));
});

app.use(errorHandler);

module.exports = app;
