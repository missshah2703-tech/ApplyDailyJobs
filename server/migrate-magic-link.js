import { pool } from "./services/db.js";

async function migrate() {
  try {
    console.log("Running magic-link / email verification migration...");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS email_verification_tokens (
        id         SERIAL PRIMARY KEY,
        user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token      TEXT UNIQUE NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        used       BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        used_at    TIMESTAMPTZ
      );
    `);

    console.log("Magic-link schema migration completed successfully.");
  } catch (err) {
    console.error("Magic-link migration failed:", err);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

migrate();
