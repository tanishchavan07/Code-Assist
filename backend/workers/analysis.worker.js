import { Worker } from "bullmq";
import redisConnection from "../config/redis.js";

const analysisWorker = new Worker(
  "analysis",
  async (job) => {
    console.log("Processing analysis job:", job.id);
    console.log("Repository:", job.data.repositoryName);
    console.log("URL:", job.data.repositoryUrl);

    return {
      success: true,
      message: "Analysis job completed",
      repositoryName: job.data.repositoryName,
    };
  },
  {
    connection: redisConnection,
  }
);

analysisWorker.on("completed", (job, result) => {
  console.log("Analysis job completed:", job.id, result);
});

analysisWorker.on("failed", (job, error) => {
  console.error("Analysis job failed:", job?.id, error.message);
});

analysisWorker.on("error", (error) => {
  console.error("Analysis worker error:", error.message);
});

export default analysisWorker;
