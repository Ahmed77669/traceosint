import rateLimit from 'express-rate-limit';
import { config } from '@traceosint/config';
import { logger } from '../utils/logger.js';

export const apiRateLimit = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests, please slow down and try again later.',
    },
  },
});

export const searchRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: config.rateLimit.anonSearchesPerHour,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.socket.remoteAddress || 'unknown';
  },
  skip: (req) => {
    // Authenticated users get higher limit
    const authHeader = req.headers.authorization;
    return !!(authHeader?.startsWith('Bearer '));
  },
  handler: (req, res) => {
    logger.warn('Search rate limit reached', { ip: req.ip, url: req.url });
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: `Anonymous users are limited to ${config.rateLimit.anonSearchesPerHour} searches per hour. Sign in to continue searching.`,
      },
    });
  },
});

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
  },
});
