import mongoose from "mongoose";

const USER_ROLES = Object.freeze(["student", "instructor", "admin"]);
const USER_STATUSES = Object.freeze(["active", "suspended", "deleted"]);

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, "First name is required."],
      trim: true,
      minlength: [2, "First name must contain at least 2 characters."],
      maxlength: [60, "First name cannot exceed 60 characters."],
    },

    lastName: {
      type: String,
      required: [true, "Last name is required."],
      trim: true,
      minlength: [1, "Last name must contain at least 1 character."],
      maxlength: [60, "Last name cannot exceed 60 characters."],
    },

    email: {
      type: String,
      required: [true, "Email address is required."],
      trim: true,
      lowercase: true,
      maxlength: [254, "Email address cannot exceed 254 characters."],
    },

    passwordHash: {
      type: String,
      required: [true, "Password hash is required."],
      select: false,
    },

    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: "User role is invalid.",
      },
      default: "student",
      required: true,
    },

    status: {
      type: String,
      enum: {
        values: USER_STATUSES,
        message: "User status is invalid.",
      },
      default: "active",
      required: true,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
      required: true,
    },

    mustChangePassword: {
      type: Boolean,
      default: false,
      required: true,
    },

    passwordChangedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    failedLoginAttempts: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
    },

    lockedUntil: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    strict: "throw",
    optimisticConcurrency: true,
    toJSON: {
      transform(document, returnedObject) {
        void document;

        delete returnedObject.passwordHash;
        delete returnedObject.failedLoginAttempts;
        delete returnedObject.lockedUntil;
        delete returnedObject.__v;

        return returnedObject;
      },
    },
    toObject: {
      transform(document, returnedObject) {
        void document;

        delete returnedObject.passwordHash;
        delete returnedObject.failedLoginAttempts;
        delete returnedObject.lockedUntil;
        delete returnedObject.__v;

        return returnedObject;
      },
    },
  },
);

userSchema.index(
  { email: 1 },
  {
    unique: true,
    name: "unique_user_email",
  },
);

userSchema.index(
  { role: 1, status: 1 },
  {
    name: "user_role_status",
  },
);

export const USER_ROLE_VALUES = USER_ROLES;
export const USER_STATUS_VALUES = USER_STATUSES;

export const User =
  mongoose.models.User || mongoose.model("User", userSchema);