
import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getAdminReports,
  getAdminReportById,
} from "../../controllers/admin/adminReportsSettingsController.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get("/", getAdminReports);
router.get("/:id", getAdminReportById);

export default router;
