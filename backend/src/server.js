import app from './app.js';
import { pool } from './config/db.js';
import { env } from './config/env.js';
import { initializeSchema } from './db/init.js';
import { seedDatabase } from './db/seed.js';

let server;

async function start() {
  try {
    await initializeSchema();
    if (env.autoSeed) {
      const seedResult = await seedDatabase();
      if (!seedResult.skipped) {
        console.log('Seeded initial demo records into PostgreSQL.');
      }
    }

    server = app.listen(env.port, () => {
      console.log(`Store Rating API server listening on port ${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

async function shutdown() {
  console.log('Shutting down server...');
  if (server) {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  } else {
    await pool.end();
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
