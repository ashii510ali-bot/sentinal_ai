
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

// Common agent controller
import {
  runAgent,
  getAgentRuns,
  getAgentRunById,
  getAgentOverview,
} from "../controllers/agentController.js";

// Individual agent controllers
import {
  runThreatDetection,
} from "../controllers/agents/threatDetectionController.js";

import {
  runPhishingDetection,
  getSocPhishingAlerts,
} from "../controllers/agents/phishingDetectionController.js";

import {
  runIncidentResponse,
} from "../controllers/agents/incidentResponseController.js";

import {
  runLogAnalysis,
} from "../controllers/agents/logAnalysisController.js";

import {
  runVulnerabilityAssessment,
} from "../controllers/agents/vulnerabilityAssessmentController.js";

import {
  runSocAssistant,
} from "../controllers/agents/socAssistantController.js";

const router = express.Router();

// Protect all agent endpoints
router.use(authMiddleware);

// ==========================================
// COMMON AI AGENT ENDPOINTS
// ==========================================

router.post("/run", runAgent);

// ==========================================
// INDIVIDUAL AI AGENTS
// ==========================================

router.post("/threat-detection/run", runThreatDetection);

router.post("/phishing-detection/run", runPhishingDetection);

router.post("/incident-response/run", runIncidentResponse);

router.post("/log-analysis/run", runLogAnalysis);

router.post(
  "/vulnerability-assessment/run",
  runVulnerabilityAssessment
);

router.post("/soc-assistant/run", runSocAssistant);

// ==========================================
// SOC PHISHING DETECTION
// ==========================================

// Get organization phishing alerts
router.get(
  "/phishing-detection/alerts",
  getSocPhishingAlerts
);

// ==========================================
// AGENT HISTORY AND STATISTICS
// ==========================================

router.get("/history", getAgentRuns);

router.get("/overview", getAgentOverview);

router.get("/runs/:id", getAgentRunById);

export default router;
