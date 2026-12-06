import { z } from "zod";

import {
  COURSE_LEVELS,
  COURSE_STATUSES,
} from "../models/course.model.js";

const trimmedText = (fieldName, minimum, maximum) =>
  z
    .string({
      error: `${fieldName} must be text.`,
    })
    .trim()
    .min(minimum, `${fieldName} must contain at least ${minimum} characters.`)
    .max(maximum, `${fieldName} cannot exceed ${maximum} characters.`);

const thumbnailSchema = z
  .object({
    url: z
      .string({
        error: "Thumbnail URL must be text.",
      })
      .trim()
      .url("Thumbnail URL must be valid.")
      .refine(
        (url) => url.startsWith("https://"),
        "Thumbnail URL must use HTTPS.",
      ),

    publicId: trimmedText("Thumbnail public ID", 1, 500),
  })
  .strict();

export const createCourseBodySchema = z
  .object({
    title: trimmedText("Course title", 3, 120),

    shortDescription: trimmedText("Short description", 10, 240),

    description: trimmedText("Course description", 30, 10_000),

    category: trimmedText("Course category", 2, 60).transform((value) =>
      value.toLowerCase(),
    ),

    level: z.enum(COURSE_LEVELS, {
      error: "Invalid course level.",
    }).default("beginner"),

    language: trimmedText("Course language", 2, 40)
      .transform((value) => value.toLowerCase())
      .default("telugu"),

    priceInPaise: z
      .number({
        error: "Course price must be a number.",
      })
      .int("Course price must be a whole number of paise.")
      .min(0, "Course price cannot be negative.")
      .max(100_000_000, "Course price exceeds the permitted maximum."),

    thumbnail: thumbnailSchema.optional(),

    durationMinutes: z
      .number({
        error: "Course duration must be a number.",
      })
      .int("Course duration must be a whole number of minutes.")
      .min(0, "Course duration cannot be negative.")
      .max(1_000_000, "Course duration exceeds the permitted maximum.")
      .default(0),

    totalLessons: z
      .number({
        error: "Total lessons must be a number.",
      })
      .int("Total lessons must be a whole number.")
      .min(0, "Total lessons cannot be negative.")
      .max(10_000, "Total lessons exceeds the permitted maximum.")
      .default(0),
  })
  .strict();

export const updateCourseBodySchema = z
  .object({
    title: trimmedText("Course title", 3, 120).optional(),

    shortDescription: trimmedText("Short description", 10, 240).optional(),

    description: trimmedText("Course description", 30, 10_000).optional(),

    category: trimmedText("Course category", 2, 60)
      .transform((value) => value.toLowerCase())
      .optional(),

    level: z
      .enum(COURSE_LEVELS, {
        error: "Invalid course level.",
      })
      .optional(),

    language: trimmedText("Course language", 2, 40)
      .transform((value) => value.toLowerCase())
      .optional(),

    priceInPaise: z
      .number({
        error: "Course price must be a number.",
      })
      .int("Course price must be a whole number of paise.")
      .min(0, "Course price cannot be negative.")
      .max(100_000_000, "Course price exceeds the permitted maximum.")
      .optional(),

    thumbnail: thumbnailSchema.nullable().optional(),

    durationMinutes: z
      .number({
        error: "Course duration must be a number.",
      })
      .int("Course duration must be a whole number of minutes.")
      .min(0, "Course duration cannot be negative.")
      .max(1_000_000, "Course duration exceeds the permitted maximum.")
      .optional(),

    totalLessons: z
      .number({
        error: "Total lessons must be a number.",
      })
      .int("Total lessons must be a whole number.")
      .min(0, "Total lessons cannot be negative.")
      .max(10_000, "Total lessons exceeds the permitted maximum.")
      .optional(),

    status: z
      .enum(COURSE_STATUSES, {
        error: "Invalid course status.",
      })
      .optional(),

    isFeatured: z
      .boolean({
        error: "Featured status must be true or false.",
      })
      .optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: "Provide at least one course field to update.",
  });

export const courseIdParamsSchema = z
  .object({
    courseId: z
      .string({
        error: "Course ID must be text.",
      })
      .trim()
      .regex(/^[a-f\d]{24}$/i, "Course ID is invalid."),
  })
  .strict();

export const courseSlugParamsSchema = z
  .object({
    slug: z
      .string({
        error: "Course slug must be text.",
      })
      .trim()
      .toLowerCase()
      .min(3, "Course slug must contain at least 3 characters.")
      .max(140, "Course slug cannot exceed 140 characters.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Course slug format is invalid.",
      ),
  })
  .strict();

export const courseListQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int("Page must be a whole number.")
      .min(1, "Page must be at least 1.")
      .default(1),

    limit: z.coerce
      .number()
      .int("Limit must be a whole number.")
      .min(1, "Limit must be at least 1.")
      .max(50, "Limit cannot exceed 50.")
      .default(12),

    search: z
      .string()
      .trim()
      .max(100, "Search text cannot exceed 100 characters.")
      .optional(),

    category: z
      .string()
      .trim()
      .min(2, "Category must contain at least 2 characters.")
      .max(60, "Category cannot exceed 60 characters.")
      .transform((value) => value.toLowerCase())
      .optional(),

    level: z
      .enum(COURSE_LEVELS, {
        error: "Invalid course level.",
      })
      .optional(),

    sort: z
      .enum(["newest", "oldest", "price-low", "price-high"], {
        error: "Invalid course sort option.",
      })
      .default("newest"),
  })
  .strict();