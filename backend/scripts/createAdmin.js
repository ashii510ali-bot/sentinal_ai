//admin987789@1212
//admin923412@sentinelai.com
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import pool from "../src/config/db.js";

dotenv.config();

const ADMIN_EMAIL = "admin923412@sentinelai.com";
const ORGANIZATION_ID = "10c9e83c-f02d-44f9-99b4-14e33937026c";

const createAdmin = async () => {
  const client = await pool.connect();

  try {
    const password = process.env.ADMIN_INITIAL_PASSWORD;

    if (!password || password.length < 12) {
      throw new Error(
        "Set ADMIN_INITIAL_PASSWORD to a strong password of at least 12 characters."
      );
    }

    await client.query("BEGIN");

    const existingAdmin = await client.query(
      "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
      [ADMIN_EMAIL]
    );

    if (existingAdmin.rows.length > 0) {
      throw new Error("Admin email already exists. No changes made.");
    }

    const organization = await client.query(
      "SELECT id FROM organizations WHERE id = $1",
      [ORGANIZATION_ID]
    );

    if (organization.rows.length === 0) {
      throw new Error("Selected organization does not exist.");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await client.query(
      `INSERT INTO users (
        full_name,
        email,
        password_hash,
        account_type,
        organization_id,
        role,
        is_active
      )
      VALUES ($1, $2, $3, 'organization', $4, 'super_admin', TRUE)
      RETURNING id, full_name, email, role, organization_id, is_active`,
      [
        "SentinelAI Super Admin",
        ADMIN_EMAIL,
        passwordHash,
        ORGANIZATION_ID,
      ]
    );

    await client.query("COMMIT");

    console.log("Super Admin created successfully:");
    console.log(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

createAdmin();
