const { ZodError } = require("zod");
const multer = require("multer");
const { AppError } = require("./AppError");
const { Prisma } = require("@prisma/client");
const { env } = require("../config/env");

function logError(error, request) {
  const safeUrl = request?.originalUrl ? request.originalUrl.split("?")[0] : undefined;
  const entry = {
    level: "error",
    timestamp: new Date().toISOString(),
    method: request?.method,
    path: safeUrl,
    errorType: error?.constructor?.name,
    code: error?.code,
  };

  if (env.NODE_ENV === "development") {
    entry.developmentOnly = true;
  }

  console.error(JSON.stringify(entry));
}

function errorHandler(error, request, response, _next) {
  logError(error, request);

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return response.status(400).json({
      success: false,
      message: "Invalid JSON request",
      error: { code: "INVALID_JSON" },
    });
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "UNSUPPORTED_FILE_TYPE") {
      return response.status(400).json({
        success: false,
        message: "Only PDF and DOCX resumes are allowed",
        error: { code: "INVALID_FILE_TYPE" },
      });
    }

    if (error.code === "LIMIT_FILE_SIZE") {
      return response.status(400).json({
        success: false,
        message: "Resume must be 5 MB or smaller",
        error: { code: "FILE_TOO_LARGE" },
      });
    }

    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return response.status(400).json({
        success: false,
        message: "Exactly one resume file is required",
        error: { code: "RESUME_REQUIRED" },
      });
    }

    return response.status(400).json({
      success: false,
      message: "File upload failed",
      error: { code: "FILE_UPLOAD_ERROR" },
    });
  }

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

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return response.status(409).json({
        success: false,
        message: "A record with these values already exists",
        error: { code: "CONFLICT" },
      });
    }
    if (error.code === "P2025") {
      return response.status(404).json({
        success: false,
        message: "The requested record was not found",
        error: { code: "NOT_FOUND" },
      });
    }
    if (error.code === "P2003") {
      return response.status(400).json({
        success: false,
        message: "The related record is invalid",
        error: { code: "INVALID_RELATION" },
      });
    }
  }

  return response.status(500).json({
    success: false,
    message: "Internal server error",
    error: { code: "INTERNAL_ERROR" },
  });
}

module.exports = { errorHandler };
