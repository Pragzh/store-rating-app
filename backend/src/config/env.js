import dotenv from 'dotenv';

dotenv.config();

const databaseUrl =
  process.env.DATABASE_URL || 'postgresql://postgres@localhost:5432/store_rating_db';

const isLocalDb =
  databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl,
  databaseSsl:
    process.env.DATABASE_SSL === 'true' ||
    (process.env.NODE_ENV === 'production' && !isLocalDb && process.env.DATABASE_SSL !== 'false'),
  jwtSecret: process.env.JWT_SECRET || 'dev_super_secret_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  serveFrontend: process.env.SERVE_FRONTEND === 'true',
  autoSeed: process.env.AUTO_SEED === 'true',
};
