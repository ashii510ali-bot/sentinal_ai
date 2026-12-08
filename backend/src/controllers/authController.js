
import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import jwt from "jsonwebtoken";

// ==========================================
// REGISTER USER
// Automatically assign users to SentinelAI Organization
// ==========================================

export const registerUser = async (req, res) => {
  const {
    fullName,
    email,
    password,
    accountType,
    organization,
  } = req.body;

  let client;
  let transactionStarted = false;

  try {
    if (!fullName || !email || !password || !accountType) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields.",
      });
    }

    if (!["individual", "organization"].includes(accountType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account type.",
      });
    }

    if (
      accountType === "organization" &&
      !organization?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Organization name is required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const cleanFullName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [cleanEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    // Find the existing SentinelAI Organization.
    // Do not create a new organization for every signup.

    const organizationResult = await client.query(
      `SELECT id
       FROM organizations
       WHERE organization_name = $1
       LIMIT 1`,
      ["SentinelAI Organization"]
    );

    if (organizationResult.rows.length === 0) {
      throw new Error(
        "SentinelAI Organization was not found."
      );
    }

    const organizationId = organizationResult.rows[0].id;

    // Create new user inside SentinelAI Organization.

    const userResult = await client.query(
      `INSERT INTO users
       (
         full_name,
         email,
         password_hash,
         account_type,
         organization_id,
         role
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING
         id,
         full_name,
         email,
         account_type,
         organization_id,
         role`,
      [
        cleanFullName,
        cleanEmail,
        passwordHash,
        accountType,
        organizationId,
        "user",
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    const user = userResult.rows[0];

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        accountType: user.account_type,
        organizationId: user.organization_id,
        role: user.role,
        mustChangePassword: false,
      },
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Registration error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });

  } finally {
    if (client) {
      client.release();
    }
  }
};

// ==========================================
// LOGIN USER
// Supports User, Super Admin and SOC Members
// ==========================================

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const result = await pool.query(
      `SELECT
         id,
         full_name,
         email,
         password_hash,
         account_type,
         organization_id,
         role,
         is_active,
         must_change_password
       FROM users
       WHERE email = $1`,
      [cleanEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    // Block inactive accounts
    if (user.is_active !== true) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    // Verify password
    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing.");
    }

    // Generate authentication token
    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
        accountType: user.account_type,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1h",
      }
    );

    await pool.query(
      `UPDATE users
       SET last_login_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [user.id]
    );

    return res.status(200).json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        accountType: user.account_type,
        organizationId: user.organization_id,
        role: user.role,
        mustChangePassword: user.must_change_password === true,
      },
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

// ==========================================
// GET USER PROFILE
// ==========================================

export const getUserProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         u.id,
         u.full_name,
         u.email,
         u.account_type,
         u.organization_id,
         u.role,
         u.is_active,
         u.must_change_password,
         u.created_at,
         u.last_login_at,
         o.organization_name
       FROM users u
       LEFT JOIN organizations o
         ON u.organization_id = o.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User profile not found.",
      });
    }

    const user = result.rows[0];

    if (user.is_active !== true) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile retrieved successfully.",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        accountType: user.account_type,
        organizationId: user.organization_id,
        role: user.role,
        isActive: user.is_active,
        mustChangePassword: user.must_change_password,
        organization: user.organization_name,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at,
      },
    });

  } catch (error) {
    console.error("Get profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve profile.",
    });
  }
};

// ==========================================
// UPDATE USER PROFILE
// ==========================================

export const updateUserProfile = async (req, res) => {
  try {
    const { fullName } = req.body;

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Full name is required.",
      });
    }

    if (fullName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Full name must contain at least 2 characters.",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET full_name = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       AND is_active = TRUE
       RETURNING
         id,
         full_name,
         email,
         account_type,
         organization_id,
         role`,
      [fullName.trim(), req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Active user account not found.",
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        accountType: user.account_type,
        organizationId: user.organization_id,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Update profile error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile.",
    });
  }
};

// ==========================================
// CHANGE PASSWORD
// Supports first-login temporary password change
// ==========================================

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Both passwords are required.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message:
          "New password must be different from your current password.",
      });
    }

    const result = await pool.query(
      `SELECT
         password_hash,
         must_change_password,
         is_active
       FROM users
       WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const user = result.rows[0];

    if (user.is_active !== true) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    const passwordMatch = await bcrypt.compare(
      currentPassword,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    const updateResult = await pool.query(
      `UPDATE users
       SET password_hash = $1,
           must_change_password = FALSE,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       AND is_active = TRUE
       RETURNING id`,
      [newPasswordHash, req.user.id]
    );

    if (updateResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "Unable to update password for this account.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
      mustChangePassword: false,
    });

  } catch (error) {
    console.error("Change password error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update password.",
    });
  }
};
