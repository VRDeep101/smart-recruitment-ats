process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test?schema=public";
process.env.JWT_SECRET = "test-only-secret-that-is-at-least-32-characters";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.NODE_ENV = "test";
process.env.AUTH_RATE_LIMIT_WINDOW_MS = "60000";
process.env.AUTH_RATE_LIMIT_MAX = "2";
process.env.TRUST_PROXY = "0";

const request = require("supertest");
const app = require("../src/app");

describe("Day 5 HTTP security", () => {
  test("returns Helmet security headers", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(response.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(response.headers["referrer-policy"]).toBe("no-referrer");
  });

  test("allows an explicitly configured CORS origin", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Origin", "http://localhost:5173");

    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  test("rejects an unauthorized CORS origin", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Origin", "https://untrusted.example");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CORS_FORBIDDEN");
  });

  test("handles allowed CORS preflight requests", async () => {
    const response = await request(app)
      .options("/api/auth/login")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "Authorization,Content-Type");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-methods"]).toContain("POST");
    expect(response.headers["access-control-allow-headers"]).toContain("Authorization");
  });

  test("limits excessive login attempts to HTTP 429", async () => {
    await request(app).post("/api/auth/login").send({});
    await request(app).post("/api/auth/login").send({});
    const limited = await request(app).post("/api/auth/login").send({});

    expect(limited.status).toBe(429);
    expect(limited.body).toEqual({
      success: false,
      message: "Too many authentication attempts",
      error: { code: "AUTH_RATE_LIMITED" },
    });
  });

  test("does not expose stack traces or internal details", async () => {
    const response = await request(app).get("/api/not-a-real-route");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(JSON.stringify(response.body)).not.toContain("node_modules");
  });
});
