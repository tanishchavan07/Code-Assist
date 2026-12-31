import analysisQueue from "../queues/analysis.queue.js";

export const createAnalysisJob = async (req, res, next) => {
  try {
    const { repositoryName, repositoryUrl } = req.body;

    if (!repositoryName || !repositoryUrl) {
      return res.status(400).json({
        success: false,
        message: "repositoryName and repositoryUrl are required",
      });
    }

    const job = await analysisQueue.add("analyze-repository", {
      repositoryName,
      repositoryUrl,
    });

    return res.status(201).json({
      success: true,
      message: "Analysis job added to queue",
      jobId: job.id,
    });
  } catch (error) {
    next(error);
  }
};
