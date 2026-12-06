import { AppError } from "../errors/app-error.js";

const VALIDATION_TARGETS = Object.freeze(["params", "query", "body"]);

export const validateRequest = (schemas) => (req, _res, next) => {
  const validatedRequest = {};
  const validationErrors = [];

  for (const target of VALIDATION_TARGETS) {
    const schema = schemas[target];

    if (!schema) {
      continue;
    }

    const result = schema.safeParse(req[target]);

    if (!result.success) {
      validationErrors.push(
        ...result.error.issues.map((issue) => ({
          field: [target, ...issue.path].join("."),
          message: issue.message,
          code: issue.code,
        })),
      );

      continue;
    }

    validatedRequest[target] = result.data;
  }

  if (validationErrors.length > 0) {
    return next(
      new AppError(
        "Request validation failed.",
        400,
        validationErrors,
      ),
    );
  }

  req.validated = validatedRequest;

  return next();
};