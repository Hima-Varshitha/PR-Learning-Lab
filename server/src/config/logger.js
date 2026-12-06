import pino from "pino";

import { env } from "./env.js";

const developmentTransport =
  env.NODE_ENV === "development"
    ? {
        target: "pino-pretty",
        options: {
          colorize: true,
          translateTime: "SYS:standard",
          ignore: "pid,hostname",
        },
      }
    : undefined;

export const logger = pino(
  {
    level: env.LOG_LEVEL,

    redact: {
      paths: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers.set-cookie",
        "*.password",
        "*.passwordHash",
        "*.token",
        "*.accessToken",
        "*.refreshToken",
        "*.secret",
        "*.apiKey",
      ],
      censor: "[REDACTED]",
    },
  },
  developmentTransport
    ? pino.transport(developmentTransport)
    : undefined,
);