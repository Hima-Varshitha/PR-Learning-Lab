import { env } from "../config/env.js";
import { AppError } from "../errors/app-error.js";
import { Session } from "../models/session.model.js";
import { User } from "../models/user.model.js";
import {
  hashPassword,
  passwordHashNeedsUpgrade,
  verifyPassword,
} from "../utils/password.js";
import {
  createSession,
  hashSessionToken,
} from "../utils/session.js";

const GENERIC_LOGIN_ERROR = "Email or password is incorrect.";

const DUMMY_PASSWORD_HASH = await hashPassword(
  "This is not a real user password.",
);

function createGenericLoginError() {
  return new AppError(GENERIC_LOGIN_ERROR, 401);
}

export function serializePublicUser(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    status: user.status,
    isEmailVerified: user.isEmailVerified,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function registerStudent({
  firstName,
  lastName,
  email,
  password,
  userAgent,
}) {
  const existingUser = await User.exists({ email });

  if (existingUser) {
    throw new AppError(
      "An account cannot be created with the provided information.",
      409,
    );
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    firstName,
    lastName,
    email,
    passwordHash,
    role: "student",
    status: "active",
  });

  const session = await createSession({
    user,
    userAgent,
  });

  return {
    user: serializePublicUser(user),
    session,
  };
}

export async function loginUser({ email, password, userAgent }) {
  const user = await User.findOne({ email }).select(
    "+passwordHash +failedLoginAttempts +lockedUntil",
  );

  if (!user) {
    await verifyPassword(DUMMY_PASSWORD_HASH, password);
    throw createGenericLoginError();
  }

  const now = new Date();

  const passwordMatches = await verifyPassword(
    user.passwordHash,
    password,
  );

  const accountIsLocked =
    user.lockedUntil instanceof Date && user.lockedUntil > now;

  if (accountIsLocked) {
    throw createGenericLoginError();
  }

    if (!passwordMatches) {
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        $or: [
          { lockedUntil: null },
          { lockedUntil: { $lte: now } },
        ],
      },
      {
        $inc: {
          failedLoginAttempts: 1,
        },
      },
      {
        new: true,
      },
    ).select("+failedLoginAttempts");

    const shouldTemporarilyLock =
      updatedUser &&
      updatedUser.failedLoginAttempts >=
        env.AUTH_MAX_FAILED_ATTEMPTS;

    if (shouldTemporarilyLock) {
      await User.updateOne(
        {
          _id: user._id,
          $or: [
            { lockedUntil: null },
            { lockedUntil: { $lte: now } },
          ],
        },
        {
          $set: {
            failedLoginAttempts: 0,
            lockedUntil: new Date(
              now.getTime() +
                env.AUTH_LOCK_MINUTES * 60 * 1000,
            ),
          },
        },
      );
    }

    throw createGenericLoginError();
  }

  if (user.status !== "active") {
    throw createGenericLoginError();
  }

  if (passwordHashNeedsUpgrade(user.passwordHash)) {
    user.passwordHash = await hashPassword(password);
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = null;
  user.lastLoginAt = now;

  await user.save();

  const session = await createSession({
    user,
    userAgent,
  });

  return {
    user: serializePublicUser(user),
    session,
  };
}

export async function logoutSession(token) {
  if (!token) {
    return;
  }

  await Session.updateOne(
    {
      tokenHash: hashSessionToken(token),
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
}

export async function revokeAllUserSessions(userId) {
  await Session.updateMany(
    {
      user: userId,
      revokedAt: null,
    },
    {
      $set: {
        revokedAt: new Date(),
      },
    },
  );
}

export async function changeUserPassword({
  userId,
  currentPassword,
  newPassword,
  userAgent,
}) {
  const user = await User.findById(userId).select("+passwordHash");

  if (!user || user.status !== "active") {
    throw new AppError("Authentication is required.", 401);
  }

  const currentPasswordIsCorrect = await verifyPassword(
    user.passwordHash,
    currentPassword,
  );

  if (!currentPasswordIsCorrect) {
    throw new AppError("Current password is incorrect.", 401);
  }

  user.passwordHash = await hashPassword(newPassword);
  user.passwordChangedAt = new Date();
  user.mustChangePassword = false;

  await user.save();

  await revokeAllUserSessions(user._id);

  const session = await createSession({
    user,
    userAgent,
  });

  return {
    user: serializePublicUser(user),
    session,
  };
}