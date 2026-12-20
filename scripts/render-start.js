// Render-only entry point. Local npm start and existing development setup are unchanged.
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const api = require('../src/app');

const dist = path.resolve(__dirname, '../frontend/dist');
const seedScripts = [
  '01_create_tables.sql',
  '03_seed_data.sql',
  '04_milestone3_updates.sql'
];

async function initializeDemoDatabase() {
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

async function start() {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    throw new Error('Frontend build is missing');
  }
  await initializeDemoDatabase();

  const app = express();
  // Keep API responses and errors in the original Express application.
  app.use((req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return api(req, res, next);
    }
    return next();
  });
  app.use(express.static(dist, { index: 'index.html' }));
  // BrowserRouter direct navigation and refresh; never return HTML for a missing asset.
  app.use((req, res) => {
    if (['GET', 'HEAD'].includes(req.method) && req.accepts('html') &&
        !path.extname(req.path)) {
      return res.sendFile(path.join(dist, 'index.html'));
    }
    return res.status(404).send('Not found');
  });

  const port = process.env.PORT || 10000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log('Smart Bike Rental frontend and API ready on port ' + port);
  });
  server.on('error', (error) => {
    console.error('Server failed:', error.message);
    process.exit(1);
  });
  process.on('SIGTERM', () => {
    server.close(() => pool.end().finally(() => process.exit(0)));
  });
}

start().catch(async (error) => {
  console.error('Render startup failed:', error.message);
  await pool.end();
  process.exit(1);
});
