
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getSocIncidents,
  getSocIncidentById,
  getSocAnalysts,
  assignSocIncident,
  updateSocIncidentStatus,
  addSocIncidentNote,
  addSocIncidentResponseAction,
} from "../controllers/incidentResponseController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/analysts", getSocAnalysts);

router.get("/", getSocIncidents);
router.get("/:id", getSocIncidentById);

router.patch("/:id/assign", assignSocIncident);
router.patch("/:id/status", updateSocIncidentStatus);

router.post("/:id/notes", addSocIncidentNote);
router.post("/:id/response-actions", addSocIncidentResponseAction);

export default router;
