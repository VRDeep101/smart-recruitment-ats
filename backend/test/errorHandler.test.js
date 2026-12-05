process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test?schema=public";
process.env.JWT_SECRET = "test-only-secret-that-is-at-least-32-characters";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.NODE_ENV = "test";

const { z } = require("zod");
const { AppError } = require("../src/errors/AppError");
const { errorHandler } = require("../src/errors/errorHandler");

function responseMock() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

describe("centralized error handler", () => {
  test("maps Zod validation errors safely", () => {
    const result = z.object({ email: z.string().email() }).safeParse({ email: "bad" });
    const response = responseMock();
    errorHandler(result.error, { method: "POST", originalUrl: "/test" }, response, jest.fn());
    expect(response.statusCode).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("maps authentication and authorization AppErrors", () => {
    const authResponse = responseMock();
    errorHandler(
      new AppError(401, "Authentication required", "AUTHENTICATION_REQUIRED"),
      { method: "GET", originalUrl: "/test" },
      authResponse,
      jest.fn()
    );
    expect(authResponse.statusCode).toBe(401);

    const forbiddenResponse = responseMock();
    errorHandler(
      new AppError(403, "Forbidden", "FORBIDDEN"),
      { method: "GET", originalUrl: "/test" },
      forbiddenResponse,
      jest.fn()
    );
    expect(forbiddenResponse.statusCode).toBe(403);
  });

  test("hides unexpected errors in production responses", () => {
    const response = responseMock();
    errorHandler(
      new Error("database password=secret"),
      { method: "GET", originalUrl: "/test" },
      response,
      jest.fn()
    );
    expect(response.statusCode).toBe(500);
    expect(response.body.message).toBe("Internal server error");
  });
});
