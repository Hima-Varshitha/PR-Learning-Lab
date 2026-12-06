import "dotenv/config";
import { z } from "zod";

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce
    .number()
    .int()
    .min(1024, "PORT must be at least 1024")
    .max(65535, "PORT must not exceed 65535")
    .default(5000),

  CLIENT_URL: z
    .string()
    .url("CLIENT_URL must be a valid URL"),

  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"])
    .default("info"),

    MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required."),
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