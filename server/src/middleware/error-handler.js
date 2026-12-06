import { env } from "../config/env.js";

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  req.log.error(
    {
      err: error,
      requestId: req.id,
      method: req.method,
      url: req.originalUrl,
    },
    "Request failed",
  );

  const statusCode =
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
      ? error.statusCode
      : 500;

  const isProduction = env.NODE_ENV === "production";

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500 && isProduction
        ? "An unexpected server error occurred."
        : error.message || "An unexpected server error occurred.",
    requestId: req.id,
    ...(isProduction ? {} : { stack: error.stack }),
  });
}