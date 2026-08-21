// src/app.ts

import express from "express";
import cors from "cors";
import prisma from "./db/prisma";
import { authMiddleware } from "./middleware/auth.middleware";
import leadRoutes from "./modules/leads/lead.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/v1/leads", leadRoutes);

export default app;

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy"
  });
});

app.get("/db-health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      message: "Database connection successful",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.get(
  "/api/me",
  authMiddleware,
  (req, res) => {
    res.json({
      success: true,
      user: req.currentUser,
    });
  }
);