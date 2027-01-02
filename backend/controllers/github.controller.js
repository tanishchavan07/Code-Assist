import { fetchGithubRepositories } from "../services/github.service.js";
import repositorySyncQueue from "../queues/repositorySync.queue.js";


import {
  saveOrUpdateRepositories,
  connectRepositoryById,
  disconnectRepositoryById,
  getConnectedRepositoriesByUser,
  getDisConnectedRepositoriesByUser ,
  syncAllRepositories,
  syncSingleRepository ,
} from "../services/repository.service.js";

export const getGithubRepositories = async (req, res, next) => {
  try {
    const result = await fetchGithubRepositories(req.user.id);

    if (!result.success) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
      });
    }

    const savedRepositories = await saveOrUpdateRepositories(
      result.userId,
      result.repositories
    );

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

    const repository = await connectRepositoryById(req.user.id, repositoryId);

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

export const disconnectRepository = async (req, res, next) => {
  try {
    const { repositoryId } = req.body;

    if (!repositoryId) {
      return res.status(400).json({
        success: false,
        message: "Repository ID is required",
      });
    }

    const repository = await disconnectRepositoryById(
      req.user.id,
      repositoryId
    );

    if (!repository) {
      return res.status(404).json({
        success: false,
        message: "Repository not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Repository disconnected successfully",
      repository,
    });
  } catch (error) {
    next(error);
  }
};

// get connected repo
export const getConnectedRepositories = async (req, res, next) => {
  try {
    const repositories = await getConnectedRepositoriesByUser(req.user.id);

    return res.status(200).json({
      success: true,
      total: repositories.length,
      repositories,
    });
  } catch (error) {
    next(error);
  }
};

//get disconnected repo
export const getDisconnectedRepositories = async (req, res) => {
  try {
    const repositories = await getDisConnectedRepositoriesByUser(req.user.id);

    return res.status(200).json({
      success: true,
      total: repositories.length,
      repositories,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const syncAllRepositoriesController = async (req, res) => {
  try {
    const job = await repositorySyncQueue.add(
      "sync-all-repositories",
      {
        userId: req.user.id,
      }
    );

    return res.status(202).json({
      success: true,
      message: "Repository synchronization job added successfully",
      jobId: job.id,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



export const syncSingleRepositoryController = async (req, res) => {
  try {
    const { repositoryId } = req.params;

    const result = await syncSingleRepository(
      req.user.id,
      repositoryId
    );

    if (!result.success) {
      return res.status(result.status || 500).json(result);
    }

    return res.status(200).json({
      success: true,
      message: "Repository synchronized successfully",
      repository: result.repository,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
