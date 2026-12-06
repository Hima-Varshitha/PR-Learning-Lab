import mongoose from "mongoose";

import { env } from "./env.js";
import { logger } from "./logger.js";

mongoose.set("strictQuery", true);

export const connectDatabase = async () => {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
      maxPoolSize: 10,
      minPoolSize: 0,
      autoIndex: env.NODE_ENV !== "production",
    });

    logger.info(
      {
        databaseName: mongoose.connection.name,
        databaseHost: mongoose.connection.host,
      },
      "MongoDB connection established successfully.",
    );
  } catch (error) {
    logger.error(
      {
        errorName: error.name,
        errorMessage: error.message,
      },
      "MongoDB connection failed.",
    );

    throw error;
  }
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  logger.info("MongoDB connection closed successfully.");
};