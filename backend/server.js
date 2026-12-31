
import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect MongoDB
    await connectDB();

    // Start Express server
    app.listen(PORT, () => {
      console.log("MongoDB Connected Successfully");
      console.log(`Code Assist Server running on port ${PORT}`);
      console.log(`Local URL: http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Server Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();
