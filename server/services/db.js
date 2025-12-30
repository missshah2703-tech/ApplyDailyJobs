import pg from 'pg';

const { Pool } = pg;

// For now, use a fixed connection string to the Supabase session pooler
// to avoid conflicts with any globally-set DATABASE_URL.
const connectionString = 'postgresql://postgres.canmcptljwbxtagfxybu:ApplyDaily03!@aws-1-ap-south-1.pooler.supabase.com:5432/postgres';

export const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL client error', err);
});
