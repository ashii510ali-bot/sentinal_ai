import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getSocDashboard } from "../controllers/socDashboardController.js";

const router = express.Router();

router.get("/", authMiddleware, getSocDashboard);

export default router;