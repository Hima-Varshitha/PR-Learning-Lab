import { AppError } from "../errors/app-error.js";
import {
  findPublishedCourseBySlug,
  listPublishedCourses,
} from "../services/course.service.js";

export const getPublishedCourses = async (req, res) => {
  const result = await listPublishedCourses(req.validated.query);

  return res.status(200).json({
    success: true,
    message: "Published courses retrieved successfully.",
    data: {
      courses: result.courses,
      pagination: result.pagination,
    },
    requestId: req.id,
  });
};

export const getPublishedCourseBySlug = async (req, res) => {
  const course = await findPublishedCourseBySlug(
    req.validated.params.slug,
  );

  if (!course) {
    throw new AppError("Published course was not found.", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Published course retrieved successfully.",
    data: {
      course,
    },
    requestId: req.id,
  });
};