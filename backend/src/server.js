
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

dotenv.config();

import pool from "./config/db.js";

// Existing Routes
import authRoutes from "./routes/authRoutes.js";
import scanRoutes from "./routes/scanRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import assistantRoutes from "./routes/assistantRoutes.js";
import agentRoutes from "./routes/agentRoutes.js";
import socIncidentRoutes from "./routes/socIncidentRoutes.js";
import threatIntelligenceRoutes from "./routes/threatIntelligenceRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import socSettingsRoutes from "./routes/socSettingsRoutes.js";
import socDashboardRoutes from "./routes/socDashboardRoutes.js";

// SOC Phishing Investigation Route
import socPhishingRoutes from "./routes/soc/socPhishingRoutes.js";

// SOC Threat Investigation Route
import socThreatRoutes from "./routes/soc/socThreatRoutes.js";

// Admin Routes
import adminSocTeamRoutes from "./routes/admin/socTeamRoutes.js";
import adminDashboardRoutes from "./routes/admin/adminDashboardRoutes.js";
import adminUserRoutes from "./routes/admin/adminUserRoutes.js";
import { startAgentQueue } from "./services/agentQueue.js";
import adminRoleRoutes from "./routes/admin/adminRoleRoutes.js";
import adminSecurityMonitoringRoutes from "./routes/admin/adminSecurityMonitoringRoutes.js";
import adminAgentRoutes from "./routes/admin/adminAgentRoutes.js";
import adminReportsRoutes from "./routes/admin/adminReportsRoutes.js";
import adminSettingsRoutes from "./routes/admin/adminSettingsRoutes.js";

const app = express();

// ==========================================
// SECURITY
// ==========================================

app.use(helmet());

// ==========================================
// CORS
// ==========================================

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:5174",
    ],
    credentials: true,
  })
);

app.use(express.json());

// ==========================================
// RATE LIMIT CONFIGURATION
// ==========================================

const createRateLimit = ({
  windowMs,
  limit,
  message,
}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    handler: (req, res) => {
      console.warn(
        `Rate limit exceeded: ${req.method} ${req.originalUrl} | IP: ${req.ip}`
      );

      res.status(429).json({
        success: false,
        message,
        error: "RATE_LIMIT_EXCEEDED",
      });
    },
  });

// General API protection
const apiLimiter = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: "Too many API requests. Please try again later.",
});

// Authentication protection
const authLimiter = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many authentication attempts. Please try again later.",
});

// Scan protection
const scanLimiter = createRateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "Too many scan requests. Please try again later.",
});

// Apply general API protection
app.use("/api", apiLimiter);

// ==========================================
// API ROUTES
// ==========================================

// Authentication
app.use("/api/auth", authLimiter, authRoutes);

// Scanning
app.use("/api/scans", scanLimiter, scanRoutes);

// Existing routes
app.use("/api/alerts", alertRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/agents", agentRoutes);

app.use("/api/soc/incidents", socIncidentRoutes);

// SOC Phishing Investigation
app.use(
  "/api/soc/phishing-investigation",
  socPhishingRoutes
);

// SOC Threat Investigation
app.use(
  "/api/soc/threat-investigations",
  socThreatRoutes
);

app.use("/api/threat-intelligence", threatIntelligenceRoutes);
app.use("/api/soc/settings", socSettingsRoutes);
app.use("/api/soc/dashboard", socDashboardRoutes);
app.use("/api/reports", reportRoutes);

// Admin Routes
app.use("/api/admin/soc-team", adminSocTeamRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/roles", adminRoleRoutes);

app.use(
  "/api/admin/security-monitoring",
  adminSecurityMonitoringRoutes
);

app.use("/api/admin/ai-agents", adminAgentRoutes);
app.use("/api/admin/reports", adminReportsRoutes);
app.use("/api/admin/settings", adminSettingsRoutes);

// ==========================================
// BACKEND HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "SentinelAI Backend is running!",
    status: "Healthy",
  });
});

// ==========================================
// POSTGRESQL CONNECTION TEST
// ==========================================

app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database, NOW() AS time"
    );

    res.status(200).json({
      success: true,
      message: "PostgreSQL connected successfully!",
      database: result.rows[0].database,
      time: result.rows[0].time,
    });
  } catch (error) {
    console.error(
      "Database connection failed:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// ==========================================
// UNKNOWN ROUTES
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
});

// ==========================================
// START BACKEND AND AI AGENT QUEUE
// ==========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(
    `SentinelAI Backend running on port ${PORT}`
  );

  await startAgentQueue();
});
