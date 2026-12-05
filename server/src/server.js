import app from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

const server = app.listen(env.PORT, () => {
  logger.info(
    {
      port: env.PORT,
      environment: env.NODE_ENV,
    },
    `PR Learning Lab API started at http://localhost:${env.PORT}`,
  );
});

server.on("error", (error) => {
  logger.fatal({ err: error }, "The HTTP server failed to start");
  process.exitCode = 1;
});

let isShuttingDown = false;

function shutDownServer(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info({ signal }, "Graceful server shutdown started");

  const forcedShutdownTimer = setTimeout(() => {
    logger.fatal("Graceful shutdown timed out. Forcing process termination.");
    process.exit(1);
  }, 10_000);

  forcedShutdownTimer.unref();

  server.close((error) => {
    clearTimeout(forcedShutdownTimer);

    if (error) {
      logger.error({ err: error }, "The HTTP server could not close cleanly");
      process.exitCode = 1;
      return;
    }

    logger.info("HTTP server closed successfully");
    process.exitCode = 0;
  });
}

process.on("SIGINT", () => shutDownServer("SIGINT"));
process.on("SIGTERM", () => shutDownServer("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled promise rejection");
  shutDownServer("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  logger.fatal({ err: error }, "Uncaught exception");
  process.exit(1);
});