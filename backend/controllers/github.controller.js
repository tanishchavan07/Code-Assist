
import { Octokit } from "@octokit/rest";
import User from "../models/User.js";

export const getGithubRepositories = async (req, res, next) => {
  try {
    // Find logged-in user and get GitHub access token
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

    const repositories = response.data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      private: repo.private,
      htmlUrl: repo.html_url,
      language: repo.language,
      defaultBranch: repo.default_branch,
      updatedAt: repo.updated_at,
    }));

    return res.status(200).json({
      success: true,
      total: repositories.length,
      repositories,
    });
  } catch (error) {
    next(error);
  }
};
