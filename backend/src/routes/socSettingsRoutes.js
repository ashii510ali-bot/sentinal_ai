import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getSocSettings,
  updateSocSetting,
} from "../controllers/socSettingsController.js";

const router = express.Router();

router.use(authMiddleware);

// Get all organization SOC settings and recent audit logs
router.get("/", getSocSettings);

// Create or update one setting
router.put("/:category/:key", updateSocSetting);

export default router;
