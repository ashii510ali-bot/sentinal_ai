
import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getAdminSettings,
  getAdminSettingsAudit,
} from "../../controllers/admin/adminReportsSettingsController.js";

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get("/", getAdminSettings);
router.get("/audit", getAdminSettingsAudit);

export default router;
