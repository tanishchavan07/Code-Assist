
import Redis from "ioredis";

const redisConnection = new Redis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  username: process.env.REDIS_USERNAME,
  password: process.env.REDIS_PASSWORD,
  lazyConnect: true,
  maxRetriesPerRequest: null,
  connectTimeout: 10000,
});

redisConnection.on("ready", () => {
  console.log("Redis Connected Successfully");
});

redisConnection.on("error", (error) => {
  console.error("Redis Error:", error.message);
});

export default redisConnection;
