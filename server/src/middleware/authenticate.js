import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import { Session } from "../models/session.model.js";
import {
  clearSessionCookie,
  getIdleTimeoutMilliseconds,
  hashSessionToken,
} from "../utils/session.js";

const SESSION_TOUCH_INTERVAL_MILLISECONDS = 5 * 60 * 1000;

function rejectAuthentication(response, next) {
  clearSessionCookie(response);

  return next(
    new AppError("Authentication is required.", 401),
  );
}

async function revokeSession(sessionId) {
  await Session.updateOne(
    {
      _id: sessionId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
}

export async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[env.SESSION_COOKIE_NAME];

    if (!token) {
      return rejectAuthentication(res, next);
    }

    const now = new Date();

    const session = await Session.findOne({
      tokenHash: hashSessionToken(token),
      revokedAt: null,
      expiresAt: { $gt: now },
    }).populate({
      path: "user",
      select:
       "firstName lastName email role status isEmailVerified mustChangePassword passwordChangedAt createdAt updatedAt",
    });

    if (!session || !session.user) {
      return rejectAuthentication(res, next);
    }

    const user = session.user;

    if (user.status !== "active") {
      await revokeSession(session._id);
      return rejectAuthentication(res, next);
    }

    if (
      user.passwordChangedAt instanceof Date &&
      session.createdAt < user.passwordChangedAt
    ) {
      await revokeSession(session._id);
      return rejectAuthentication(res, next);
    }

    const idleTimeoutMilliseconds =
      getIdleTimeoutMilliseconds(user.role);

    const sessionHasBeenIdleTooLong =
      now.getTime() - session.lastUsedAt.getTime() >
      idleTimeoutMilliseconds;

    if (sessionHasBeenIdleTooLong) {
      await revokeSession(session._id);
      return rejectAuthentication(res, next);
    }

    const shouldUpdateLastUsedTime =
      now.getTime() - session.lastUsedAt.getTime() >=
      SESSION_TOUCH_INTERVAL_MILLISECONDS;

    if (shouldUpdateLastUsedTime) {
      await Session.updateOne(
        {
          _id: session._id,
          revokedAt: null,
        },
        {
          $set: {
            lastUsedAt: now,
          },
        },
      );
    }

    req.auth = Object.freeze({
      user,
      sessionId: session._id,
    });

    return next();
  } catch (error) {
    return next(error);
  }
}

export function authorizeRoles(...permittedRoles) {
  const permittedRoleSet = new Set(permittedRoles);

  return function roleAuthorizationMiddleware(req, res, next) {
    void res;

    if (!req.auth?.user) {
      return next(
        new AppError("Authentication is required.", 401),
      );
    }
    if (req.auth.user.mustChangePassword) {
      return next(
        new AppError(
          "You must change your temporary password before performing this action.",
          403,
        ),
      );
    }

    if (!permittedRoleSet.has(req.auth.user.role)) {
      return next(
        new AppError(
          "You do not have permission to perform this action.",
          403,
        ),
      );
    }

    return next();
  };
}