import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      select: false,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    lastUsedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    revokedAt: {
      type: Date,
      default: null,
    },

    userAgent: {
      type: String,
      maxlength: 512,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
    strict: "throw",
    versionKey: false,
  },
);

sessionSchema.index(
  { expiresAt: 1 },
  {
    expireAfterSeconds: 0,
    name: "delete_expired_sessions",
  },
);

sessionSchema.index(
  { user: 1, revokedAt: 1, expiresAt: 1 },
  {
    name: "active_sessions_by_user",
  },
);

export const Session =
  mongoose.models.Session || mongoose.model("Session", sessionSchema);