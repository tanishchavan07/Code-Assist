
import "dotenv/config";

import app from "./app.js";
import connectDB from "./config/db.js";
import redisConnection from "./config/redis.js";
import "./workers/repositorySync.worker.js";


const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect MongoDB
    await connectDB();

    // Connect Redis Cloud
    if (redisConnection.status === "wait") {
      await redisConnection.connect();
    }

    const redisStatus = await redisConnection.ping();
    console.log("Redis Ping:", redisStatus);

    // Start BullMQ analysis worker
    await import("./workers/analysis.worker.js");

    // Start Express server
    app.listen(PORT, () => {
      console.log(`Code Assist Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Server Startup Failed:", error.message);

    redisConnection.disconnect();
    process.exit(1);
  }
};

startServer();
