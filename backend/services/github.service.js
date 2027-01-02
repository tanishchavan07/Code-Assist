import crypto from "crypto";
import { Octokit } from "@octokit/rest";
import User from "../models/User.js";

export const generateOAuthState = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const buildGithubAuthUrl = (state) => {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: process.env.GITHUB_CALLBACK_URL,
    scope: "read:user user:email repo",
    state,
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
};

export const exchangeCodeForAccessToken = async (code) => {
  const tokenResponse = await fetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: process.env.GITHUB_CALLBACK_URL,
      }),
    }
  );

  const tokenData = await tokenResponse.json();

  if (!tokenResponse.ok || tokenData.error || !tokenData.access_token) {
    return null;
  }

  return tokenData.access_token;
};

export const fetchGithubUser = async (accessToken) => {
  const githubResponse = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
    },
  });

  if (!githubResponse.ok) {
    return null;
  }

  return await githubResponse.json();
};

export const saveGithubAccount = async (userId, githubUser, accessToken) => {
  await User.findByIdAndUpdate(userId, {
    githubId: String(githubUser.id),
    githubUsername: githubUser.login,
    githubAccessToken: accessToken,
    isGithubConnected: true,
  });
};

export const fetchGithubRepositories = async (userId) => {
   // Find logged-in user
  const user = await User.findById(userId).select("+githubAccessToken");

  if (!user || !user.isGithubConnected || !user.githubAccessToken) {
    return {
      success: false,
      status: 400,
      message: "GitHub account is not connected",
    };
  }
// Connect to GitHub API
  const octokit = new Octokit({
    auth: user.githubAccessToken,
  });
// Fetch repositories
  const repositories = await octokit.paginate(
    octokit.rest.repos.listForAuthenticatedUser,
    {
      sort: "updated",
      per_page: 100,
      visibility: "all",
    }
  );

  return {
    success: true,
    userId: user._id,
    repositories,
  };
};



export const fetchSingleGithubRepository = async (userId, owner, repo) => {
  const user = await User.findById(userId).select("+githubAccessToken");

  if (!user || !user.isGithubConnected || !user.githubAccessToken) {
    return {
      success: false,
      status: 400,
      message: "GitHub account is not connected",
    };
  }

  const octokit = new Octokit({
    auth: user.githubAccessToken,
  });

  const response = await octokit.rest.repos.get({
    owner,
    repo,
  });

  return {
    success: true,
    repository: response.data,
  };
};
