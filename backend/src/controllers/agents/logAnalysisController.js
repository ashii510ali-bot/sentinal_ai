
import { createAgentRun } from "./agentControllerHelper.js";

// Run Log Analysis Agent
export const runLogAnalysis = async (req, res) => {
  try {
    const { taskInput, taskType } = req.body;

    // Validate log input
    if (
      !taskInput ||
      typeof taskInput !== "object" ||
      Array.isArray(taskInput)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid log analysis input.",
      });
    }

    // Logs are required
    if (
      typeof taskInput.logs !== "string" ||
      !taskInput.logs.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Log data is required for analysis.",
      });
    }

    // Limit log content
    if (taskInput.logs.length > 4500) {
      return res.status(400).json({
        success: false,
        message: "Log content must not exceed 4,500 characters.",
      });
    }

    // Validate optional metadata
    const optionalFields = [
      "source",
      "systemName",
      "timeRange",
    ];

    for (const field of optionalFields) {
      if (
        taskInput[field] !== undefined &&
        (
          typeof taskInput[field] !== "string" ||
          taskInput[field].length > 100
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}. It must be text under 100 characters.`,
        });
      }
    }

    // Validate task type
    if (
      taskType !== undefined &&
      (
        typeof taskType !== "string" ||
        !taskType.trim() ||
        taskType.length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task type.",
      });
    }

    // Prepare clean input
    req.body.taskInput = {
      logs: taskInput.logs.trim(),
      source: taskInput.source?.trim() || "system",
      systemName: taskInput.systemName?.trim() || "Unknown System",
      timeRange: taskInput.timeRange?.trim() || "Not specified",
    };

    // Add task to background queue
    return createAgentRun(
      req,
      res,
      "log_analysis",
      "log_analysis"
    );

  } catch (error) {
    console.error("Log Analysis Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit log analysis task.",
    });
  }
};
