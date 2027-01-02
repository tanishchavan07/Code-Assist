
import mongoose from "mongoose";

const repositorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    githubRepoId: {
      type: Number,
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    fullName: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      default: null,
    },

    htmlUrl: {
      type: String,
      required: true,
    },

    private: {
      type: Boolean,
      default: false,
    },

    language: {
      type: String,
      default: null,
    },

    defaultBranch: {
      type: String,
      default: "main",
    },

    lastSyncedAt: {
      type: Date,
      default: Date.now,
    },
    isConnected: {
    type: Boolean,
    default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate repositories for the same user
repositorySchema.index(
  { userId: 1, githubRepoId: 1 },
  { unique: true }
);

const Repository = mongoose.model("Repository", repositorySchema);

export default Repository;
