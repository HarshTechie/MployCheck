import type { Server } from 'node:http';

import { buildApp } from './app';
import { connectDb, disconnectDb } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';

async function main(): Promise<void> {
  await connectDb();

  const app = buildApp();
  const server: Server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, prefix: env.API_PREFIX },
      `[server] listening on http://localhost:${env.PORT}${env.API_PREFIX}`,
    );
  });

  server.keepAliveTimeout = 65_000; // > AWS ALB idle (60s) to avoid 502s.
  server.headersTimeout = 66_000;

  registerShutdown(server);
}

function registerShutdown(server: Server): void {
  let shuttingDown = false;

  const shutdown = async (signal: string, code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, '[server] shutting down');

    const forceQuit = setTimeout(() => {
      logger.error('[server] graceful shutdown timed out — exiting hard');
      process.exit(1);
    }, 10_000);
    forceQuit.unref();

    server.close(async () => {
      try {
        await disconnectDb();
      } catch (err) {
        logger.error({ err }, '[server] error while disconnecting db');
      }
      clearTimeout(forceQuit);
      process.exit(code);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.fatal({ reason }, '[server] unhandled rejection');
    void shutdown('unhandledRejection', 1);
  });
  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, '[server] uncaught exception');
    void shutdown('uncaughtException', 1);
  });
}

main().catch((err) => {
  logger.fatal({ err }, '[server] bootstrap failed');
  process.exit(1);
});
