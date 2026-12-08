
import { createAgentRun } from "./agentControllerHelper.js";

export const runLogAnalysis = (req, res) =>
  createAgentRun(
    req,
    res,
    "log_analysis",
    "log_analysis"
  );
