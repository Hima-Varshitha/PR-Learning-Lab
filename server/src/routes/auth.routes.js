import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  changePassword,
  getCurrentUser,
  login,
  logout,
  register,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { validateRequest } from "../middleware/validate-request.js";
import { verifyRequestOrigin } from "../middleware/verify-origin.js";
import {
  changePasswordRequestSchema,
  loginRequestSchema,
  registerRequestSchema,
} from "../validations/auth.validation.js";

const authRouter = Router();

const registrationRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many registration attempts. Please try again later.",
  },
});

const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

const passwordChangeRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many password-change attempts. Please try again later.",
  },
});

authRouter.use(verifyRequestOrigin);

authRouter.post(
  "/register",
  registrationRateLimiter,
  validateRequest(registerRequestSchema),
  register,
);

authRouter.post(
  "/login",
  loginRateLimiter,
  validateRequest(loginRequestSchema),
  login,
);

authRouter.post("/logout", logout);

authRouter.get("/me", authenticate, getCurrentUser);

authRouter.post(
  "/change-password",
  passwordChangeRateLimiter,
  authenticate,
  validateRequest(changePasswordRequestSchema),
  changePassword,
);

export default authRouter;