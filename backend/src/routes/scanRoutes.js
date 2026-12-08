
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  createScan,
  getScanHistory,
  getDashboardStats,
} from "../controllers/scanController.js";

const router = express.Router();

// Get dashboard statistics
router.get("/dashboard-stats", authMiddleware, getDashboardStats);

// Get logged-in user's scan history
router.get("/history", authMiddleware, getScanHistory);

// Create a new security scan
router.post("/", authMiddleware, createScan);

export default router;
