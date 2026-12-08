
import { createAgentRun } from "./agentControllerHelper.js";

// Send an Incident Response task to the existing sequential AI queue
export const runIncidentResponse = async (req, res) => {
  return createAgentRun(
    req,
    res,
    "incident_response",
    "incident_assessment"
  );
};
