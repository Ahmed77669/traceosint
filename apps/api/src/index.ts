import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { config } from '@traceosint/config';
import { logger } from './utils/logger.js';
import { connectDb } from './lib/prisma.js';
import { connectRedis } from './lib/redis.js';
import { startHeartbeat } from './services/sse.service.js';
import { registerAllPlatforms } from './platforms/index.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { apiRateLimit } from './middleware/ratelimit.middleware.js';
import routes from './routes/index.js';

async function main() {
  const app = express();

  // Basic security headers
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }));

  // CORS
  app.use(cors({
    origin: (origin, callback) => {
      // Allow localhost and any local origins
      if (!origin || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  }));

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // Logging
  app.use(morgan('tiny', {
    stream: { write: (msg) => logger.info(msg.trim()) },
    skip: (req) => req.url === '/api/health',
  }));

  app.set('trust proxy', 1);

  // Global rate limit for /api
  app.use('/api', apiRateLimit);

  // Mount API routes
  app.use('/api', routes);

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found' } });
  });

  // Global error handler
  app.use(errorMiddleware);

  // Register all 12 platform checkers
  registerAllPlatforms();

  // Connect to DB and Redis gracefully
  await connectDb().catch(() => {});
  await connectRedis().catch(() => {});

  // Start background SSE keepalive loop
  startHeartbeat();

  const port = config.api.port;
  app.listen(port, () => {
    logger.info(`TraceOSINT API server listening on http://localhost:${port}`);
    logger.info(`Environment: ${config.env} | Mock mode: ${config.search.mockMode}`);
  });
}

main().catch((err) => {
  console.error('Fatal API startup error:', err);
  process.exit(1);
});
