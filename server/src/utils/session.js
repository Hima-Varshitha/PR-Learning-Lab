import { createHash, randomBytes } from "node:crypto";

import { env } from "../config/env.js";
import { Session } from "../models/session.model.js";

const SESSION_TOKEN_BYTES = 32;
const MILLISECONDS_PER_MINUTE = 60 * 1000;
const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;

function getAbsoluteSessionHours(role) {
  switch (role) {
    case "admin":
      return env.ADMIN_SESSION_HOURS;

    case "instructor":
      return env.INSTRUCTOR_SESSION_HOURS;

    case "student":
    default:
      return env.STUDENT_SESSION_HOURS;
  }
}

export function getIdleTimeoutMilliseconds(role) {
  switch (role) {
    case "admin":
      return env.ADMIN_IDLE_TIMEOUT_MINUTES * MILLISECONDS_PER_MINUTE;

    case "instructor":
      return env.INSTRUCTOR_IDLE_TIMEOUT_MINUTES * MILLISECONDS_PER_MINUTE;

    case "student":
    default:
      return env.STUDENT_IDLE_TIMEOUT_MINUTES * MILLISECONDS_PER_MINUTE;
  }
}

export function hashSessionToken(token) {
  return createHash("sha256").update(token, "utf8").digest("base64url");
}

export async function createSession({ user, userAgent }) {
  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");

  const absoluteLifetimeMilliseconds =
    getAbsoluteSessionHours(user.role) * MILLISECONDS_PER_HOUR;

  const expiresAt = new Date(Date.now() + absoluteLifetimeMilliseconds);

  await Session.create({
    user: user._id,
    tokenHash: hashSessionToken(token),
    expiresAt,
    lastUsedAt: new Date(),
    userAgent:
      typeof userAgent === "string" ? userAgent.slice(0, 512) : null,
  });

  return {
    token,
    expiresAt,
  };
}

export function setSessionCookie(response, token, expiresAt) {
  response.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response) {
  response.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}