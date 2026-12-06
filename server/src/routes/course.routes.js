import { Router } from "express";

import {
  getPublishedCourseBySlug,
  getPublishedCourses,
} from "../controllers/course.controller.js";
import { validateRequest } from "../middleware/validate-request.js";
import {
  courseListQuerySchema,
  courseSlugParamsSchema,
} from "../validations/course.validation.js";

const courseRouter = Router();

courseRouter.get(
  "/",
  validateRequest({
    query: courseListQuerySchema,
  }),
  getPublishedCourses,
);

courseRouter.get(
  "/slug/:slug",
  validateRequest({
    params: courseSlugParamsSchema,
  }),
  getPublishedCourseBySlug,
);

export { courseRouter };