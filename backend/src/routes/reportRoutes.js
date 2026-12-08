
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getReportsDashboard,
  getReports,
  getReportById,
  generateReport,
  downloadReport,
} from "../controllers/reportController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/dashboard", getReportsDashboard);

router.get("/", getReports);

router.post("/generate", generateReport);

// Download must be registered before the general report ID route.
router.get("/:id/download", downloadReport);

router.get("/:id", getReportById);

export default router;
