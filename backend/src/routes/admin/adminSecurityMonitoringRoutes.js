
import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getSecurityMonitoringOverview,
  getAdminSecurityAlerts,
  getAdminScanHistory,
} from "../../controllers/admin/adminSecurityMonitoringController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/overview", getSecurityMonitoringOverview);
router.get("/alerts", getAdminSecurityAlerts);
router.get("/scans", getAdminScanHistory);

export default router;
