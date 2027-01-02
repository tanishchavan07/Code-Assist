
import { Octokit } from "@octokit/rest";
import User from "../models/User.js";
import Repository from "../models/Repository.js";

export const getGithubRepositories = async (req, res, next) => {
  try {
    // Find logged-in user
    const user = await User.findById(req.user.id)
      .select("+githubAccessToken");

    if (!user || !user.isGithubConnected || !user.githubAccessToken) {
      return res.status(400).json({
        success: false,
        message: "GitHub account is not connected",
      });
    }

    // Connect to GitHub API
    const octokit = new Octokit({
      auth: user.githubAccessToken,
    });

    // Fetch repositories
    const response = await octokit.rest.repos.listForAuthenticatedUser({
      sort: "updated",
      per_page: 100,
      page: 1,
      visibility: "all",
    });

    const repositories = response.data;

    // Save or update repositories in MongoDB
    const operations = repositories.map((repo) => ({
      updateOne: {
        filter: {
          userId: user._id,
          githubRepoId: repo.id,
        },
        update: {
          $set: {
            name: repo.name,
            fullName: repo.full_name,
            description: repo.description,
            htmlUrl: repo.html_url,
            private: repo.private,
            language: repo.language,
            defaultBranch: repo.default_branch,
            lastSyncedAt: new Date(),
          },
          $setOnInsert: {
            userId: user._id,
            githubRepoId: repo.id,
          },
        },
        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await Repository.bulkWrite(operations);
    }

    // Return saved repository information
    const savedRepositories = await Repository.find({
      userId: user._id,
    }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Repositories fetched and saved successfully",
      total: savedRepositories.length,
      repositories: savedRepositories,
    });
  } catch (error) {
    next(error);
  }
};


// to check which repo is select by user for analysis
export const connectRepository = async (req, res, next) => {
  try {
    const { repositoryId } = req.body;

    if (!repositoryId) {
      return res.status(400).json({
        success: false,
        message: "Repository ID is required",
      });
    }

    // Find repository belonging to logged-in user
    const repository = await Repository.findOneAndUpdate(
      {
        _id: repositoryId,
        userId: req.user.id,
      },
      {
        isConnected: true,
      },
      { new: true }
    );

    if (!repository) {
      return res.status(404).json({
        success: false,
        message: "Repository not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Repository connected successfully",
      repository,
    });
  } catch (error) {
    next(error);
  }
};
