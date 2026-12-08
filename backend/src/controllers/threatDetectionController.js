
import { createAgentRun } from "./agentControllerHelper.js";

export const runThreatDetection = (req, res) =>
  createAgentRun(
    req,
    res,
    "threat_detection",
    "threat_analysis"
  );
