import { pool } from "./services/db.js";

async function migrate() {
  try {
    console.log("Running admin dashboard schema migration...");

    // Ensure jobs table exists (used for admin stats)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS jobs (
        id              SERIAL PRIMARY KEY,
        user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
        source          VARCHAR(50) NOT NULL,
        external_id     VARCHAR(255),
        title           VARCHAR(255) NOT NULL,
        company_name    VARCHAR(255),
        location        VARCHAR(255),
        job_url         TEXT,
        raw_payload     JSONB,
        status          VARCHAR(50) NOT NULL DEFAULT 'new',
        created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    console.log("Ensured jobs table exists.");

    // Ensure automation_paused column exists on profiles
    await pool.query(`
      ALTER TABLE profiles
      ADD COLUMN IF NOT EXISTS automation_paused BOOLEAN NOT NULL DEFAULT FALSE;
    `);

    console.log("Ensured profiles.automation_paused column exists.");

    console.log("Admin dashboard schema migration completed successfully.");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

migrate();
