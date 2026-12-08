
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getAlerts,
  markAlertAsRead,
  markAllAlertsAsRead,
  resolveAlert,
  deleteAlert,
} from "../controllers/alertController.js";

const router = express.Router();

// Get all alerts and summary
router.get("/", authMiddleware, getAlerts);

// Mark all alerts as read
router.patch("/read-all", authMiddleware, markAllAlertsAsRead);

// Mark one alert as read
router.patch("/:id/read", authMiddleware, markAlertAsRead);

// Resolve one alert
router.patch("/:id/resolve", authMiddleware, resolveAlert);

// Delete one alert
router.delete("/:id", authMiddleware, deleteAlert);

export default router;
