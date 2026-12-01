const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("1h"),
  JWT_ISSUER: z.string().min(1).default("smart-recruitment-ats"),
  JWT_AUDIENCE: z.string().min(1).default("smart-recruitment-ats-web"),
  CORS_ORIGIN: z.string().min(1),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  UPLOAD_DIR: z.string().min(1).default("uploads/resumes"),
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

module.exports = { env };
