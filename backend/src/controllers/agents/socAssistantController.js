
import { createAgentRun } from "./agentControllerHelper.js";

// Run SOC Assistant Agent
export const runSocAssistant = async (req, res) => {
  try {
    const { taskInput, taskType } = req.body;

    // Validate input object
    if (
      !taskInput ||
      typeof taskInput !== "object" ||
      Array.isArray(taskInput)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid SOC assistant input.",
      });
    }

    // Analyst question is required
    if (
      typeof taskInput.question !== "string" ||
      !taskInput.question.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question for SOC Assistant.",
      });
    }

    // Question length validation
    if (taskInput.question.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Question must not exceed 3,000 characters.",
      });
    }

    // Validate optional context
    const optionalFields = [
      "context",
      "topic",
      "severity",
    ];

    for (const field of optionalFields) {
      if (
        taskInput[field] !== undefined &&
        (
          typeof taskInput[field] !== "string" ||
          taskInput[field].length > 1500
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}. It must be text under 1,500 characters.`,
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
      question: taskInput.question.trim(),
      context: taskInput.context?.trim() || "No additional context",
      topic: taskInput.topic?.trim() || "General cybersecurity",
      severity: taskInput.severity?.trim() || "Not specified",
    };

    // Add task to background queue
    return createAgentRun(
      req,
      res,
      "soc_assistant",
      "soc_assistance"
    );

  } catch (error) {
    console.error("SOC Assistant Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit SOC assistant task.",
    });
  }
};
