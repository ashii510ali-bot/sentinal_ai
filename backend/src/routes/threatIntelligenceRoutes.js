import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getThreatIndicators,
  getThreatIndicatorById,
  createThreatIndicator,
  markThreatIndicatorReviewed,
  runThreatIntelligenceAnalysis,
} from "../controllers/threatIntelligenceController.js";

const router = express.Router();

// Authentication middleware will use the existing login session later.
router.use(authMiddleware);

// Get indicators with search and filters
router.get("/", getThreatIndicators);

// Add an indicator
router.post("/", createThreatIndicator);

// Get one indicator and its analysis history
router.get("/:id", getThreatIndicatorById);

// Mark indicator as reviewed
router.patch("/:id/review", markThreatIndicatorReviewed);

// Run existing Threat Detection Agent on an indicator
router.post("/:id/analyze", runThreatIntelligenceAnalysis);

export default router;