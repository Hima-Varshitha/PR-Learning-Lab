import "dotenv/config";

import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce
    .number()
    .int()
    .min(1024, "PORT must be at least 1024.")
    .max(65535, "PORT must not exceed 65535.")
    .default(5000),

  CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL."),

  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required."),

  SESSION_COOKIE_NAME: z
    .string()
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "SESSION_COOKIE_NAME contains unsupported characters.",
    )
    .default("pr_learning_lab_session"),

  STUDENT_SESSION_HOURS: z.coerce
    .number()
    .int()
    .min(1)
    .max(168)
    .default(168),

  INSTRUCTOR_SESSION_HOURS: z.coerce
    .number()
    .int()
    .min(1)
    .max(24)
    .default(24),

  ADMIN_SESSION_HOURS: z.coerce
    .number()
    .int()
    .min(1)
    .max(12)
    .default(12),

  STUDENT_IDLE_TIMEOUT_MINUTES: z.coerce
    .number()
    .int()
    .min(30)
    .max(1440)
    .default(1440),

  INSTRUCTOR_IDLE_TIMEOUT_MINUTES: z.coerce
    .number()
    .int()
    .min(15)
    .max(120)
    .default(120),

  ADMIN_IDLE_TIMEOUT_MINUTES: z.coerce
    .number()
    .int()
    .min(10)
    .max(30)
    .default(30),

  AUTH_MAX_FAILED_ATTEMPTS: z.coerce
    .number()
    .int()
    .min(3)
    .max(10)
    .default(5),

  AUTH_LOCK_MINUTES: z.coerce
    .number()
    .int()
    .min(5)
    .max(60)
    .default(15),
});

const validationResult = environmentSchema.safeParse(process.env);

if (!validationResult.success) {
  const formattedErrors = validationResult.error.issues.map((issue) => ({
    variable: issue.path.join("."),
    message: issue.message,
  }));

  console.error(
    "Invalid environment configuration:",
    JSON.stringify(formattedErrors, null, 2),
  );

  throw new Error(
    "The server cannot start because its environment configuration is invalid.",
  );
}

export const env = Object.freeze(validationResult.data);