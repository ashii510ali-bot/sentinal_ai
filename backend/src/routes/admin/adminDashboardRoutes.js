
import express from "express";

import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getAdminDashboardStats,
} from "../../controllers/admin/adminDashboardController.js";

const router = express.Router();

// Only authenticated Super Admin can access
router.use(authMiddleware);
router.use(adminMiddleware);

// Dashboard Statistics
router.get("/stats", getAdminDashboardStats);

export default router;
