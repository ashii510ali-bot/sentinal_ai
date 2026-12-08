
import { createAgentRun } from "./agentControllerHelper.js";

export const runSocAssistant = (req, res) =>
  createAgentRun(
    req,
    res,
    "soc_assistant",
    "soc_assistance"
  );
