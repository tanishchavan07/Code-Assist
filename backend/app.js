
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import { protect } from "./middleware/auth.middleware.js";
import { createAnalysisJob } from "./controllers/analysis.controller.js";

//about authencation
import {
  registerUser,
  loginUser,
  logoutUser,
  connectGithub,
  githubCallback,
} from "./controllers/auth.controller.js";

// about github processing
import { 
  getGithubRepositories,
  connectRepository, 
  disconnectRepository,
  getConnectedRepositories,
  getDisconnectedRepositories,
  syncAllRepositoriesController,
  syncSingleRepositoryController,
  
 } from "./controllers/github.controller.js";


const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use(cookieParser());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

app.use("/api", limiter);

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Code Assist API is running",
  });
});

// API health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
    timestamp: new Date().toISOString(),
  });
});

// Analysis route
app.post("/api/analysis", createAnalysisJob);

// Auth routes
app.post("/api/auth/register", registerUser);
app.post("/api/auth/login", loginUser);
app.post("/api/auth/logout", logoutUser);

// GitHub OAuth
app.get("/api/auth/github", protect, connectGithub);
app.get("/api/auth/github/callback", protect, githubCallback);

// github controller overall
app.get( "/api/github/repositories", protect, getGithubRepositories );
app.get("/api/github/repositories/connected", protect, getConnectedRepositories);
app.patch("/api/github/repositories/connect", protect, connectRepository ); //update only one field so patch
app.patch("/api/github/repositories/disconnect", protect, disconnectRepository);
app.get("/api/github/repositories/connected", protect, getConnectedRepositories);
app.get("/api/github/repositories/disconnected", protect, getDisconnectedRepositories);
app.post("/api/github/repositories/sync", protect, syncAllRepositoriesController);
app.post("/api/github/repositories/:repositoryId/sync", protect, syncSingleRepositoryController);


app.get("/api/auth/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Authenticated successfully",
    userId: req.user.id,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

export default app;
