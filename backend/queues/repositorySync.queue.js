//- Sync All repositories.
//- Individual repository synchronization.
//- Background synchronization jobs


import { Queue } from "bullmq";
import redisConnection from "../config/redis.js";

const repositorySyncQueue = new Queue("repository-sync", {
  connection: redisConnection,
});

export default repositorySyncQueue;

