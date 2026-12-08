
import express from "express";

import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  createSocMember,
  getSocMembers,
  updateSocMemberStatus,
  resetSocMemberPassword,
} from "../../controllers/admin/socTeamController.js";

const router = express.Router();

// Authentication and Admin Authorization
router.use(authMiddleware);
router.use(adminMiddleware);

// Create SOC Member
router.post("/", createSocMember);

// Get All SOC Members
router.get("/", getSocMembers);

// Activate / Deactivate SOC Member
router.patch("/:id/status", updateSocMemberStatus);

// Reset SOC Member Password
router.patch("/:id/password", resetSocMemberPassword);

export default router;
