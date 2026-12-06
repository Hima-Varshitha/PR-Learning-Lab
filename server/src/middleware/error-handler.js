import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";

const normalizeError = (error) => {
  if (error instanceof AppError) {
    return error;
  }

  if (error?.name === "ValidationError" && error?.errors) {
    const details = Object.values(error.errors).map((validationError) => ({
      field: validationError.path,
      message: validationError.message,
      code: validationError.kind || "validation",
    }));

    return new AppError("Database validation failed.", 400, details);
  }

  if (error?.name === "CastError") {
    return new AppError("The provided resource identifier is invalid.", 400, [
      {
        field: error.path || "identifier",
        message: "Invalid identifier format.",
        code: "invalid_identifier",
      },
    ]);
  }

  if (error?.name === "StrictModeError") {
    return new AppError(
      "The request contains a field that is not permitted.",
      400,
    );
  }

  if (error?.code === 11000) {
    const duplicateFields = Object.keys(
      error.keyPattern || error.keyValue || {},
    );

    return new AppError(
      "A resource with the same unique value already exists.",
      409,
      duplicateFields.map((field) => ({
        field,
        message: `${field} must be unique.`,
        code: "duplicate_value",
      })),
    );
  }

  return error;
};

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const normalizedError = normalizeError(error);

  const statusCode =
    Number.isInteger(normalizedError.statusCode) &&
    normalizedError.statusCode >= 400 &&
    normalizedError.statusCode <= 599
      ? normalizedError.statusCode
      : 500;

  const isProduction = env.NODE_ENV === "production";
  const isOperational =
    normalizedError.isOperational === true && statusCode < 500;

  const logContext = {
    errorName: normalizedError.name,
    errorMessage: normalizedError.message,
    statusCode,
    requestId: req.id,
    method: req.method,
    url: req.originalUrl,
  };

  if (isOperational) {
    req.log.warn(logContext, "Request rejected");
  } else {
    req.log.error(
      {
        ...logContext,
        err: normalizedError,
      },
      "Request failed",
    );
  }

  const responseMessage =
    statusCode === 500 && isProduction
      ? "An unexpected server error occurred."
      : normalizedError.message || "An unexpected server error occurred.";

  return res.status(statusCode).json({
    success: false,
    message: responseMessage,
    requestId: req.id,

    ...(normalizedError.details
      ? { errors: normalizedError.details }
      : {}),

    ...(!isProduction && normalizedError.stack
      ? { stack: normalizedError.stack }
      : {}),
  });
}