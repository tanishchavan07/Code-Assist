//1. Receives a job from the repository-sync queue.
//2. Gets the user's ID from the job.
//3. Calls your existing syncAllRepositories() service.
//4. Updates MongoDB with the latest GitHub repository information.
//5. Marks the job completed or failed.



import { Worker } from "bullmq";
import redisConnection from "../config/redis.js";
import { syncAllRepositories } from "../services/repository.service.js";

const repositorySyncWorker = new Worker(
  "repository-sync",
  async (job) => {
    console.log("Processing repository sync job:", job.id);

    const { userId } = job.data;

    const result = await syncAllRepositories(userId);

    if (!result.success) {
      throw new Error(result.message || "Repository synchronization failed");
    }

    console.log("Repositories synchronized:", result.total);

    return {
      success: true,
      total: result.total,
      message: "Repositories synchronized successfully",
    };
  },
  {
    connection: redisConnection,
  }
);

repositorySyncWorker.on("completed", (job, result) => {
  console.log("Repository sync completed:", job.id, result);
});

repositorySyncWorker.on("failed", (job, error) => {
  console.error("Repository sync failed:", job?.id, error.message);
});

repositorySyncWorker.on("error", (error) => {
  console.error("Repository sync worker error:", error.message);
});

export default repositorySyncWorker;
