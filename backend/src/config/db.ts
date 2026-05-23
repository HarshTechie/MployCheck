import mongoose from 'mongoose';

import { env } from './env';
import { logger } from './logger';

mongoose.set('strictQuery', true);
mongoose.set('autoIndex', env.NODE_ENV !== 'production');

let attempts = 0;
const MAX_ATTEMPTS = 5;

export async function connectDb(): Promise<typeof mongoose> {
  while (attempts < MAX_ATTEMPTS) {
    try {
      const conn = await mongoose.connect(env.MONGO_URI, {
        dbName: env.MONGO_DB_NAME,
        serverSelectionTimeoutMS: 10_000,
        maxPoolSize: 20,
      });
      logger.info(
        { dbName: env.MONGO_DB_NAME, host: conn.connection.host },
        '[db] connected',
      );
      attachLifecycleHandlers();
      return conn;
    } catch (err) {
      attempts++;
      const backoff = Math.min(15_000, 1000 * 2 ** attempts);
      logger.error({ err, attempts }, `[db] connect failed — retrying in ${backoff}ms`);
      if (attempts >= MAX_ATTEMPTS) throw err;
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
  throw new Error('[db] exhausted reconnection attempts');
}

function attachLifecycleHandlers(): void {
  mongoose.connection.on('disconnected', () => logger.warn('[db] disconnected'));
  mongoose.connection.on('reconnected', () => logger.info('[db] reconnected'));
  mongoose.connection.on('error', (err) => logger.error({ err }, '[db] error'));
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  logger.info('[db] closed');
}
