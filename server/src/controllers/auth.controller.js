import { env } from "../config/env.js";
import {
  changeUserPassword,
  loginUser,
  logoutSession,
  registerStudent,
  serializePublicUser,
} from "../services/auth.service.js";
import {
  clearSessionCookie,
  setSessionCookie,
} from "../utils/session.js";

export async function register(req, res) {
  const result = await registerStudent({
    ...req.validated.body,
    userAgent: req.get("user-agent"),
  });

  setSessionCookie(
    res,
    result.session.token,
    result.session.expiresAt,
  );

  return res.status(201).json({
    success: true,
    message: "Student account created successfully.",
    data: {
      user: result.user,
    },
    requestId: req.id,
  });
}

export async function login(req, res) {
  const result = await loginUser({
    ...req.validated.body,
    userAgent: req.get("user-agent"),
  });

  setSessionCookie(
    res,
    result.session.token,
    result.session.expiresAt,
  );

  return res.status(200).json({
    success: true,
    message: "Login successful.",
    data: {
      user: result.user,
    },
    requestId: req.id,
  });
}

export async function logout(req, res) {
  const token = req.cookies?.[env.SESSION_COOKIE_NAME];

  await logoutSession(token);
  clearSessionCookie(res);

  return res.status(200).json({
    success: true,
    message: "Logout successful.",
    requestId: req.id,
  });
}

export function getCurrentUser(req, res) {
  return res.status(200).json({
    success: true,
    message: "Current user retrieved successfully.",
    data: {
      user: serializePublicUser(req.auth.user),
    },
    requestId: req.id,
  });
}

export async function changePassword(req, res) {
  const result = await changeUserPassword({
    userId: req.auth.user._id,
    ...req.validated.body,
    userAgent: req.get("user-agent"),
  });

  setSessionCookie(
    res,
    result.session.token,
    result.session.expiresAt,
  );

  return res.status(200).json({
    success: true,
    message: "Password changed successfully.",
    data: {
      user: result.user,
    },
    requestId: req.id,
  });
}