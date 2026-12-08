
import { createAgentRun } from "./agentControllerHelper.js";

// Run Threat Detection Agent
export const runThreatDetection = async (req, res) => {
  return createAgentRun(
    req,
    res,
    "threat_detection",
    "threat_analysis"
  );
};
