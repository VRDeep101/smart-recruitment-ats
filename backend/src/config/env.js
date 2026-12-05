const dotenv = require("dotenv");
const { z } = require("zod");
const { URL } = require("node:url");

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("1h"),
  JWT_ISSUER: z.string().min(1).default("smart-recruitment-ats"),
  JWT_AUDIENCE: z.string().min(1).default("smart-recruitment-ats-web"),
  CORS_ORIGIN: z.string().min(1),
  CORS_METHODS: z.string().default("GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS"),
  CORS_ALLOWED_HEADERS: z.string().default("Authorization,Content-Type,Accept"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  UPLOAD_DIR: z.string().min(1).default("uploads/resumes"),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Invalid environment configuration: ${result.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ")}`
  );
}

const env = result.data;
env.corsOrigins = env.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
env.corsMethods = env.CORS_METHODS.split(",").map((method) => method.trim()).filter(Boolean);
env.corsAllowedHeaders = env.CORS_ALLOWED_HEADERS.split(",").map((header) => header.trim()).filter(Boolean);

if (env.corsOrigins.includes("*")) {
  throw new Error("Wildcard CORS origins are not allowed");
}

for (const origin of env.corsOrigins) {
  if (origin !== "null") {
    try {
      const parsed = new URL(origin);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Invalid CORS origin protocol");
      }
    } catch {
      throw new Error("CORS origins must be absolute HTTP(S) URLs");
    }
  }

  if (env.NODE_ENV === "production" && parsedProductionOrigin(origin)) {
    throw new Error("Local development origins are not allowed in production");
  }
}

function parsedProductionOrigin(origin) {
  try {
    const parsed = new URL(origin);
    return ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  } catch {
    return true;
  }
}

module.exports = { env };
