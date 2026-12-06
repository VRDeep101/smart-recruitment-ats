process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test?schema=public";
process.env.JWT_SECRET = "test-only-secret-that-is-at-least-32-characters";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.NODE_ENV = "test";

jest.mock("../src/config/prisma", () => ({
  prisma: {
    $queryRaw: jest.fn(),
  },
}));

const request = require("supertest");
const app = require("../src/app");
const { prisma } = require("../src/config/prisma");

describe("GET /health", () => {
  test("returns 200 when the database responds", async () => {
    prisma.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("healthy");
    expect(response.body.database).toBe("connected");
    expect(Date.parse(response.body.timestamp)).not.toBeNaN();
  });

  test("returns 503 without exposing database details", async () => {
    prisma.$queryRaw.mockRejectedValue(new Error("postgres://secret/password@host/db"));

    const response = await request(app).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "unhealthy",
      database: "unavailable",
      timestamp: expect.any(String),
    });
    expect(JSON.stringify(response.body)).not.toContain("postgres");
  });
});
