import Repository from "../models/Repository.js";

import { fetchGithubRepositories ,fetchSingleGithubRepository } from "./github.service.js";


export const saveOrUpdateRepositories = async (userId, repositories) => {
  // Save or update repositories in MongoDB
  const operations = repositories.map((repo) => ({
    updateOne: {
      filter: {
        userId,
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
          userId,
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
  return await Repository.find({ userId }).sort({ updatedAt: -1 });
};

export const connectRepositoryById = async (userId, repositoryId) => {
  return await Repository.findOneAndUpdate(
    {
      _id: repositoryId,
      userId,
    },
    {
      isConnected: true,
    },
    { new: true }
  );
};

export const disconnectRepositoryById = async (userId, repositoryId) => {
  return await Repository.findOneAndUpdate(
    {
      _id: repositoryId,
      userId,
    },
    {
      isConnected: false,
    },
    { new: true }
  );
};

export const getConnectedRepositoriesByUser = async (userId) => {
  return await Repository.find({
    userId,
    isConnected: true,
  }).sort({ updatedAt: -1 });
};

export const getDisConnectedRepositoriesByUser = async (userId) => {
  return await Repository.find({
    userId,
    isConnected: false,
  }).sort({ updatedAt: -1 });
};





// Synchronize all repositories for a user
export const syncAllRepositories = async (userId) => {
  // 1. Fetch latest repositories from GitHub
  const result = await fetchGithubRepositories(userId);

  if (!result.success) {
    return result;
  }

  // 2. Save new repositories and update existing ones
  const repositories = await saveOrUpdateRepositories(
    userId,
    result.repositories
  );

  // 3. Return synchronized repositories
  return {
    success: true,
    total: repositories.length,
    repositories,
  };
};



export const syncSingleRepository = async (userId, repositoryId) => {
  // Find repository belonging to logged-in user
  const existingRepository = await Repository.findOne({
    _id: repositoryId,
    userId,
  });

  if (!existingRepository) {
    return {
      success: false,
      status: 404,
      message: "Repository not found",
    };
  }

  // Get owner and repository name
  const [owner, repo] = existingRepository.fullName.split("/");

  // Fetch latest repository details from GitHub
  const result = await fetchSingleGithubRepository(
    userId,
    owner,
    repo
  );

  if (!result.success) {
    return result;
  }

  const githubRepo = result.repository;

  // Update only the selected MongoDB repository
  const updatedRepository = await Repository.findOneAndUpdate(
    {
      _id: repositoryId,
      userId,
    },
    {
      $set: {
        name: githubRepo.name,
        fullName: githubRepo.full_name,
        description: githubRepo.description,
        htmlUrl: githubRepo.html_url,
        private: githubRepo.private,
        language: githubRepo.language,
        defaultBranch: githubRepo.default_branch,
        lastSyncedAt: new Date(),
      },
    },
    { new: true }
  );

  return {
    success: true,
    repository: updatedRepository,
  };
};
