
import express from "express";

import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getAdminUsers,
  updateAdminUserStatus,
} from "../../controllers/admin/adminUserController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/", getAdminUsers);
router.patch("/:id/status", updateAdminUserStatus);

export default router;
