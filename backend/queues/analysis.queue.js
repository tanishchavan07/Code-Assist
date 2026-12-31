import { Queue } from "bullmq";
import redisConnection from "../config/redis.js";

const analysisQueue = new Queue("analysis", {
  connection: redisConnection,
});

export default analysisQueue;
