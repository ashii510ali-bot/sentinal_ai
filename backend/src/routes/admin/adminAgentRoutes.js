
import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getAdminAgentOverview,
  getAdminAgentRuns,
  getAdminAgentRunById,
} from "../../controllers/admin/adminAgentController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/overview", getAdminAgentOverview);
router.get("/runs", getAdminAgentRuns);
router.get("/runs/:id", getAdminAgentRunById);

export default router;
