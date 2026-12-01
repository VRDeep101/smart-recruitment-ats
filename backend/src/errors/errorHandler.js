const { ZodError } = require("zod");
const { AppError } = require("./AppError");
const { env } = require("../config/env");

function errorHandler(error, _request, response, _next) {
  if (error instanceof ZodError) {
    return response.status(400).json({
      success: false,
      message: "Invalid request",
      error: {
        code: "VALIDATION_ERROR",
        fields: error.flatten().fieldErrors,
      },
    });
  }

  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      success: false,
      message: error.message,
      error: { code: error.code },
    });
  }

  if (env.NODE_ENV !== "production") {
    console.error(error);
  }

  return response.status(500).json({
    success: false,
    message: "Internal server error",
    error: { code: "INTERNAL_ERROR" },
  });
}

module.exports = { errorHandler };
