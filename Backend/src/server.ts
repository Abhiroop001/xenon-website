import 'dotenv/config';
import './config/dns.config.js'; // Must be first — overrides system DNS before network calls
import mongoose from 'mongoose';
import { connectDB } from './config/db.config.js';
import { redisClient } from './config/redis.config.js';
import app from './app.js';

const PORT = parseInt(process.env['PORT'] ?? '8080', 10);

async function bootstrap(): Promise<void> {
  await connectDB();
  await redisClient.connect();

  const server = app.listen(PORT, () => {
    console.log(`[Server] Xenon Society backend running on port ${PORT}`);
    console.log(`[Server] Environment: ${process.env['NODE_ENV'] ?? 'development'}`);
  });

  const gracefulShutdown = (signal: string) => {
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await mongoose.connection.close();
        if (typeof redisClient.quit === 'function') {
          await redisClient.quit();
        }
        console.log('[Server] Connections closed. Exiting cleanly.');
      } catch (err) {
        console.error('[Server] Error during shutdown:', err);
      }
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

bootstrap().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
