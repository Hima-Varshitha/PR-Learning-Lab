import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";

const SAFE_HTTP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function verifyRequestOrigin(req, res, next) {
  void res;

  if (SAFE_HTTP_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  const fetchSite = req.get("sec-fetch-site");

  if (fetchSite === "cross-site") {
    return next(
      new AppError(
        "This cross-site request is not permitted.",
        403,
      ),
    );
  }

  if (origin && origin !== env.CLIENT_URL) {
    return next(
      new AppError(
        "This request origin is not permitted.",
        403,
      ),
    );
  }

  if (env.NODE_ENV === "production" && !origin) {
    return next(
      new AppError(
        "A valid request origin is required.",
        403,
      ),
    );
  }

  return next();
}