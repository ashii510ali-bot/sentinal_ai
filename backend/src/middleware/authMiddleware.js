
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

const authMiddleware = async (req, res, next) => {
  try {
    // 1. Check authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please login.",
      });
    }

    // 2. Verify JWT token
    const token = authHeader.split(" ")[1];

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Fetch current account status from database
    const result = await pool.query(
      `SELECT
        id,
        role,
        account_type,
        organization_id,
        is_active,
        must_change_password
       FROM users
       WHERE id = $1`,
      [decoded.id]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Account not found. Please login again.",
      });
    }

    const user = result.rows[0];

    // 4. Check whether account is active
    if (user.is_active !== true) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    // 5. Attach fresh database user information
    req.user = {
      id: user.id,
      role: user.role,
      accountType: user.account_type,
      organizationId: user.organization_id,
      mustChangePassword: user.must_change_password === true,
    };

    // 6. Allow only the password-change endpoint
    // while the temporary password is still active.
    const isPasswordChangeRequest =
      req.method === "PUT" &&
      req.originalUrl.split("?")[0] ===
        "/api/auth/change-password";

    if (
      req.user.mustChangePassword &&
      !isPasswordChangeRequest
    ) {
      return res.status(403).json({
        success: false,
        code: "PASSWORD_CHANGE_REQUIRED",
        message:
          "You must change your temporary password before accessing SentinelAI.",
      });
    }

    // 7. Continue to requested protected route
    next();
  } catch (error) {
    // Invalid or expired JWT
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token. Please login again.",
      });
    }

    console.error("Authentication middleware error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Authentication service temporarily unavailable.",
    });
  }
};

export default authMiddleware;
