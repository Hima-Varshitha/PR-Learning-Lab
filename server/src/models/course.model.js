import mongoose from "mongoose";

export const COURSE_LEVELS = Object.freeze([
  "beginner",
  "intermediate",
  "advanced",
  "all-levels",
]);

export const COURSE_STATUSES = Object.freeze([
  "draft",
  "published",
  "archived",
]);

const thumbnailSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      trim: true,
      maxlength: 2_000,
      match: [/^https:\/\//i, "Thumbnail URL must use HTTPS."],
    },

    publicId: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  {
    _id: false,
    strict: "throw",
  },
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required."],
      trim: true,
      minlength: [3, "Course title must contain at least 3 characters."],
      maxlength: [120, "Course title cannot exceed 120 characters."],
    },

    slug: {
      type: String,
      required: [true, "Course slug is required."],
      trim: true,
      lowercase: true,
      minlength: [3, "Course slug must contain at least 3 characters."],
      maxlength: [140, "Course slug cannot exceed 140 characters."],
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Course slug may contain lowercase letters, numbers and single hyphens.",
      ],
    },

    shortDescription: {
      type: String,
      required: [true, "Short description is required."],
      trim: true,
      minlength: [
        10,
        "Short description must contain at least 10 characters.",
      ],
      maxlength: [
        240,
        "Short description cannot exceed 240 characters.",
      ],
    },

    description: {
      type: String,
      required: [true, "Course description is required."],
      trim: true,
      minlength: [30, "Course description must contain at least 30 characters."],
      maxlength: [10_000, "Course description cannot exceed 10,000 characters."],
    },

    category: {
      type: String,
      required: [true, "Course category is required."],
      trim: true,
      lowercase: true,
      minlength: [2, "Course category must contain at least 2 characters."],
      maxlength: [60, "Course category cannot exceed 60 characters."],
    },

    level: {
      type: String,
      enum: {
        values: COURSE_LEVELS,
        message: "Invalid course level.",
      },
      default: "beginner",
    },

    language: {
      type: String,
      required: [true, "Course language is required."],
      trim: true,
      lowercase: true,
      minlength: [2, "Course language must contain at least 2 characters."],
      maxlength: [40, "Course language cannot exceed 40 characters."],
      default: "telugu",
    },

    priceInPaise: {
      type: Number,
      required: [true, "Course price is required."],
      min: [0, "Course price cannot be negative."],
      max: [100_000_000, "Course price exceeds the permitted maximum."],
      validate: {
        validator: Number.isSafeInteger,
        message: "Course price must be stored as a whole number of paise.",
      },
    },

    currency: {
      type: String,
      enum: {
        values: ["INR"],
        message: "Only INR is currently supported.",
      },
      default: "INR",
    },

    thumbnail: {
      type: thumbnailSchema,
      default: undefined,
    },

    durationMinutes: {
      type: Number,
      min: [0, "Course duration cannot be negative."],
      max: [1_000_000, "Course duration exceeds the permitted maximum."],
      validate: {
        validator: (value) =>
          value === undefined || Number.isSafeInteger(value),
        message: "Course duration must be a whole number of minutes.",
      },
      default: 0,
    },

    totalLessons: {
      type: Number,
      min: [0, "Total lessons cannot be negative."],
      max: [10_000, "Total lessons exceeds the permitted maximum."],
      validate: {
        validator: Number.isSafeInteger,
        message: "Total lessons must be a whole number.",
      },
      default: 0,
    },

    status: {
      type: String,
      enum: {
        values: COURSE_STATUSES,
        message: "Invalid course status.",
      },
      default: "draft",
      index: true,
    },

    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Course creator is required."],
      immutable: true,
      index: true,
    },

    publishedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    strict: "throw",
    optimisticConcurrency: true,
    versionKey: "__v",
    toJSON: {
      virtuals: true,
      transform: (_document, returnedObject) => {
        delete returnedObject.__v;
        return returnedObject;
      },
    },
    toObject: {
      virtuals: true,
    },
  },
);

courseSchema.index(
  { slug: 1 },
  {
    unique: true,
    name: "unique_course_slug",
  },
);

courseSchema.index(
  { status: 1, category: 1, createdAt: -1 },
  {
    name: "course_catalog_filter",
  },
);

courseSchema.index(
  { title: "text", shortDescription: "text", description: "text" },
  {
    name: "course_text_search",
    weights: {
      title: 10,
      shortDescription: 5,
      description: 1,
    },
  },
);

courseSchema.pre("validate", function setPublishedDate() {
  if (this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  if (this.status !== "published") {
    this.publishedAt = null;
  }
});

export const Course =
  mongoose.models.Course || mongoose.model("Course", courseSchema);