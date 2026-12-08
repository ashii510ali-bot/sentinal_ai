
import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";

import {
  getSocThreatAlerts,
  runSocThreatInvestigation,
  getSocThreatInvestigation,
} from "../../controllers/soc/socThreatController.js";

const router = express.Router();

router.use(authMiddleware);

// IMPORTANT: /alerts must be before /:alertId
router.get("/alerts", getSocThreatAlerts);

router.post("/run", runSocThreatInvestigation);

router.get("/:alertId", getSocThreatInvestigation);

export default router;
