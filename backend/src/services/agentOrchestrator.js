
import {
  runThreatDetectionAgent,
} from "../agents/threatDetectionAgent.js";

import {
  runPhishingDetectionAgent,
} from "../agents/phishingDetectionAgent.js";

import {
  runIncidentResponseAgent,
} from "../agents/incidentResponseAgent.js";

import {
  runLogAnalysisAgent,
} from "../agents/logAnalysisAgent.js";

import {
  runVulnerabilityAssessmentAgent,
} from "../agents/vulnerabilityAssessmentAgent.js";

import {
  runSocAssistantAgent,
} from "../agents/socAssistantAgent.js";

// --------------------------------------------------
// SOC INVESTIGATION AGENTS
// --------------------------------------------------

import {
  runSocPhishingInvestigationAgent,
} from "../agents/soc/phishingInvestigationAgent.js";

import {
  runSocThreatInvestigationAgent,
} from "../agents/soc/threatInvestigationAgent.js";

// --------------------------------------------------
// USER DASHBOARD AGENTS
// SOC agents are intentionally excluded
// --------------------------------------------------

const agentRegistry = {
  threat_detection: {
    name: "Threat Detection Agent",
    execute: runThreatDetectionAgent,
  },

  phishing_detection: {
    name: "Phishing Detection Agent",
    execute: runPhishingDetectionAgent,
  },

  incident_response: {
    name: "Incident Response Agent",
    execute: runIncidentResponseAgent,
  },

  log_analysis: {
    name: "Log Analysis Agent",
    execute: runLogAnalysisAgent,
  },

  vulnerability_assessment: {
    name: "Vulnerability Assessment Agent",
    execute: runVulnerabilityAssessmentAgent,
  },

  soc_assistant: {
    name: "SOC Assistant Agent",
    execute: runSocAssistantAgent,
  },
};

// --------------------------------------------------
// SOC TEAM INVESTIGATION AGENTS
// Separate from User Dashboard agents
// --------------------------------------------------

const socAgentRegistry = {
  soc_phishing_investigation: {
    name: "SOC Phishing Investigation Agent",
    execute: runSocPhishingInvestigationAgent,
  },

  soc_threat_investigation: {
    name: "SOC Threat Investigation Agent",
    execute: runSocThreatInvestigationAgent,
  },
};

// --------------------------------------------------
// USER DASHBOARD: Get available agents
// SOC agents are intentionally excluded
// --------------------------------------------------

export const getAvailableAgents = () => {
  return Object.entries(agentRegistry).map(
    ([agentKey, agent]) => ({
      agentKey,
      agentName: agent.name,
    })
  );
};

// --------------------------------------------------
// SOC TEAM: Get available SOC investigation agents
// --------------------------------------------------

export const getAvailableSocAgents = () => {
  return Object.entries(socAgentRegistry).map(
    ([agentKey, agent]) => ({
      agentKey,
      agentName: agent.name,
    })
  );
};

// --------------------------------------------------
// Execute selected AI agent
// Supports both registries for the backend queue
// --------------------------------------------------

export const executeAgent = async (
  agentKey,
  taskInput
) => {
  // Search both registries.
  // User agents and SOC agents remain separate.

  const agent =
    agentRegistry[agentKey] ||
    socAgentRegistry[agentKey];

  // Check agent availability
  if (!agent) {
    throw new Error(
      `Unknown AI agent: ${agentKey}`
    );
  }

  // Validate task input
  if (
    !taskInput ||
    typeof taskInput !== "object" ||
    Array.isArray(taskInput)
  ) {
    throw new Error(
      "Invalid AI agent task input."
    );
  }

  console.log(
    `Executing ${agent.name}...`
  );

  // Execute specialized agent
  const result = await agent.execute(taskInput);

  if (
    !result ||
    typeof result !== "object" ||
    Array.isArray(result)
  ) {
    throw new Error(
      `${agent.name} returned an invalid result.`
    );
  }

  // Preserve all specialized analysis fields.
  // Includes SOC investigation fields,
  // riskScore, confidence and future fields.

  return {
    ...result,

    agentKey,
    agentName: agent.name,

    summary: result.summary || "",

    riskLevel: result.riskLevel || "unknown",

    findings: Array.isArray(result.findings)
      ? result.findings
      : [],

    recommendations: Array.isArray(
      result.recommendations
    )
      ? result.recommendations
      : [],

    model: result.model || null,

    executionTimeMs:
      result.executionTimeMs || null,
  };
};
