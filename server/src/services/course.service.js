import { Course } from "../models/course.model.js";

const PUBLIC_COURSE_FIELDS = Object.freeze({
  title: 1,
  slug: 1,
  shortDescription: 1,
  category: 1,
  level: 1,
  language: 1,
  priceInPaise: 1,
  currency: 1,
  thumbnail: 1,
  durationMinutes: 1,
  totalLessons: 1,
  isFeatured: 1,
  publishedAt: 1,
  createdAt: 1,
  updatedAt: 1,
});

const COURSE_SORT_OPTIONS = Object.freeze({
  newest: {
    publishedAt: -1,
    _id: -1,
  },

  oldest: {
    publishedAt: 1,
    _id: 1,
  },

  "price-low": {
    priceInPaise: 1,
    _id: 1,
  },

  "price-high": {
    priceInPaise: -1,
    _id: -1,
  },
});

export const listPublishedCourses = async ({
  page,
  limit,
  search,
  category,
  level,
  sort,
}) => {
  const filter = {
    status: "published",
  };

  if (category) {
    filter.category = category;
  }

  if (level) {
    filter.level = level;
  }

  if (search) {
    filter.$text = {
      $search: search,
    };
  }

  const skip = (page - 1) * limit;
  const sortOption = COURSE_SORT_OPTIONS[sort];

  const [courses, totalCourses] = await Promise.all([
    Course.find(filter)
      .select(PUBLIC_COURSE_FIELDS)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),

    Course.countDocuments(filter).exec(),
  ]);

  const totalPages =
    totalCourses === 0 ? 0 : Math.ceil(totalCourses / limit);

  return {
    courses,
    pagination: {
      page,
      limit,
      totalCourses,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1 && totalPages > 0,
    },
  };
};

export const findPublishedCourseBySlug = async (slug) =>
  Course.findOne({
    slug,
    status: "published",
  })
    .select({
      ...PUBLIC_COURSE_FIELDS,
      description: 1,
    })
    .lean()
    .exec();