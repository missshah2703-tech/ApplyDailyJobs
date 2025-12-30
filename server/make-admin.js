import { pool } from "./services/db.js";

async function makeAdmin() {
  const email = process.argv[2];

  if (!email) {
    console.error("Usage: node server/make-admin.js <email>");
    process.exit(1);
  }

  try {
    const result = await pool.query(
      "UPDATE users SET role = 'admin', updated_at = NOW() WHERE email = $1 RETURNING id, email, role",
      [email]
    );

    if (result.rowCount === 0) {
      console.log(`No user found with email: ${email}`);
    } else {
      console.log("Updated user to admin:", result.rows[0]);
    }
  } catch (err) {
    console.error("Failed to make admin:", err);
  } finally {
    await pool.end();
  }
}

makeAdmin();
