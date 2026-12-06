import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";

let httpServer;
let isShuttingDown = false;

const startServer = async () => {
  try {
    /*
     * The API must not accept requests until its database connection
     * has been established successfully.
     */
    await connectDatabase();

    httpServer = app.listen(env.PORT, () => {
      logger.info(
        {
          port: env.PORT,
          environment: env.NODE_ENV,
        },
        `PR Learning Lab API started at http://localhost:${env.PORT}`,
      );
    });
  } catch (error) {
    logger.fatal(
      {
        errorName: error.name,
        errorMessage: error.message,
      },
      "The application could not start.",
    );

    process.exitCode = 1;
  }
};

const shutdown = async (reason, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  logger.info({ reason }, "Graceful shutdown started.");

  /*
   * This timer prevents the application from hanging forever if an
   * existing request or external connection refuses to close.
   */
  const forcedShutdownTimer = setTimeout(() => {
    logger.fatal("Graceful shutdown timed out. Forcing process exit.");
    process.exit(1);
  }, 10_000);

  forcedShutdownTimer.unref();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }

    await disconnectDatabase();

    clearTimeout(forcedShutdownTimer);

    logger.info("Graceful shutdown completed.");
    process.exit(exitCode);
  } catch (error) {
    clearTimeout(forcedShutdownTimer);

    logger.error(
      {
        errorName: error.name,
        errorMessage: error.message,
      },
      "An error occurred during graceful shutdown.",
    );

    process.exit(1);
  }
};

process.on("SIGINT", () => {
  void shutdown("SIGINT received", 0);
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM received", 0);
});

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection.");
  void shutdown("Unhandled promise rejection", 1);
});

process.on("uncaughtException", (error) => {
  logger.fatal(
    {
      errorName: error.name,
      errorMessage: error.message,
      stack: error.stack,
    },
    "Uncaught exception.",
  );

  void shutdown("Uncaught exception", 1);
});

await startServer();