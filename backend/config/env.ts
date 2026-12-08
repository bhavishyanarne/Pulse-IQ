import dotenv from 'dotenv';

dotenv.config();

export const ENV = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: process.env.DATABASE_PATH || './database/pulse_iq.db',
};
