// Initialize a fresh fictional demonstration database during a production build.
// Existing databases are never dropped or reseeded. Local npm start is unchanged.
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcrypt');

const seedScripts = [
  '01_create_tables.sql',
  '03_seed_data.sql',
  '04_milestone3_updates.sql'
];

async function initializeDemoDatabase(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize first starts; PostgreSQL rolls back initialization as a unit.
    await client.query('SELECT pg_advisory_xact_lock(20261220)');
    const { rows } = await client.query(
      "SELECT to_regclass('public.users') AS users_table"
    );
    if (!rows[0].users_table) {
      const adminPassword = process.env.DEMO_ADMIN_PASSWORD;
      const riderPassword = process.env.DEMO_RIDER_PASSWORD;
      for (const value of [adminPassword, riderPassword]) {
        if (!value || value.length < 16 || Buffer.byteLength(value, 'utf8') > 72) {
          throw new Error('Generated demo account passwords are missing or invalid');
        }
      }

      for (const name of seedScripts) {
        // These known SQL files contain only top-level BEGIN/COMMIT markers.
        // Keep the full initial schema and seed operation in this transaction.
        const sql = fs.readFileSync(path.resolve(__dirname, '../schema', name), 'utf8')
          .replace(/^\s*(?:BEGIN|COMMIT);\s*$/gim, '');
        await client.query(sql);
      }
      const adminHash = await bcrypt.hash(adminPassword, 12);
      const riderHash = await bcrypt.hash(riderPassword, 12);
      await client.query(
        "UPDATE users SET password_hash = $1, full_name = 'Demo Administrator' WHERE email = 'admin@example.com' AND role = 'admin'",
        [adminHash]
      );
      await client.query(
        "UPDATE users SET password_hash = $1, full_name = 'Demo Rider' WHERE email = 'student@example.com' AND role = 'rider'",
        [riderHash]
      );
    }

    // Fail clearly on an incomplete or incompatible database rather than reseeding it.
    await client.query('SELECT full_name, created_at FROM users LIMIT 0');
    await client.query('SELECT distance_km, co2_saved_g, calories_burned FROM rentals LIMIT 0');
    await client.query('COMMIT');
    console.log('Demo database schema ready');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}


async function main() {
  if (process.env.SMARTBIKE_INIT_DEMO_DB !== 'true') {
    console.log('Skipping demo database initialization (opt-in required)');
    return;
  }
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    console.log('Skipping seed on non-production deployment');
    return;
  }
  // Neon may expose both a pooled runtime URL and a direct URL for migrations.
  if (process.env.DATABASE_URL_UNPOOLED) {
    process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;
  }
  const pool = require('../src/config/db');
  try {
    await initializeDemoDatabase(pool);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Demo database setup failed:', error.code || error.name);
  console.error('Verify the database connection, configuration and schema.');
  process.exitCode = 1;
});
