import 'dotenv/config';
import './config/dns.config.js'; // Must be first — overrides system DNS before network calls
import { connectDB } from './config/db.config.js';
import { redisClient } from './config/redis.config.js';
import app from './app.js';

const PORT = parseInt(process.env['PORT'] ?? '8080', 10);

async function bootstrap(): Promise<void> {
  await connectDB();
  await redisClient.connect();

  app.listen(PORT, () => {
    console.log(`[Server] Xenon Society backend running on port ${PORT}`);
    console.log(`[Server] Environment: ${process.env['NODE_ENV'] ?? 'development'}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
