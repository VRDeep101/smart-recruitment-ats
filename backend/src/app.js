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

const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, "Origin is not allowed", "CORS_FORBIDDEN"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));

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
