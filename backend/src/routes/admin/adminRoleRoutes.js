
import express from "express";
import authMiddleware from "../../middleware/authMiddleware.js";
import adminMiddleware from "../../middleware/adminMiddleware.js";

import {
  getAdminRoles,
  updateUserRole,
  getRoleManagedUsers,
} from "../../controllers/admin/adminRoleController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/", getAdminRoles);
router.get("/users", getRoleManagedUsers);
router.patch("/:id", updateUserRole);

export default router;
