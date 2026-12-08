
import express from "express";

import authMiddleware from "../../middleware/authMiddleware.js";

import {
  runSocPhishingInvestigation,
  getSocPhishingInvestigation,
} from "../../controllers/soc/socPhishingController.js";

const router = express.Router();

// Protect all SOC phishing investigation endpoints
router.use(authMiddleware);

// ==========================================
// SOC PHISHING INVESTIGATION
// ==========================================

// Start investigation
router.post(
  "/run",
  runSocPhishingInvestigation
);

// Retrieve latest investigation for an alert
router.get(
  "/:alertId",
  getSocPhishingInvestigation
);

export default router;
