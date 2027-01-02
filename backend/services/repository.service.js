import Repository from "../models/Repository.js";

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