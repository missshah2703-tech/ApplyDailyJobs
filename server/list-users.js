import { pool } from "./services/db.js";

async function listUsers() {
  try {
    const res = await pool.query("SELECT id, email, role, status FROM users ORDER BY id DESC LIMIT 20");
    console.log("Last 20 users:");
    for (const row of res.rows) {
      console.log(row);
    }
  } catch (err) {
    console.error("Failed to list users:", err);
  } finally {
    await pool.end();
  }
}

listUsers();
