import bcrypt from "bcryptjs";
import { pool } from "./services/db.js";

async function setPassword() {
  const email = process.argv[2];
  const plainPassword = process.argv[3];

  if (!email || !plainPassword) {
    console.error("Usage: node server/set-password.js <email> <newPassword>");
    process.exit(1);
  }

  try {
    const passwordHash = await bcrypt.hash(plainPassword, 10);

    const res = await pool.query(
      "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2 RETURNING id, email, role, status",
      [passwordHash, email]
    );

    if (res.rowCount === 0) {
      console.log(`No user found with email: ${email}`);
    } else {
      console.log("Password updated for:", res.rows[0]);
    }
  } catch (err) {
    console.error("Failed to set password:", err);
  } finally {
    await pool.end();
  }
}

setPassword();
