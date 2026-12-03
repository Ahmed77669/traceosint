import Redis from 'ioredis';
import { config } from '@traceosint/config';
import { logger } from '../utils/logger.js';

let redis: Redis | null = null;
let redisAvailable = false;

export function getRedis(): Redis {
  if (!redis) {
    redis = new Redis(config.redis.url, {
      lazyConnect: true,
      retryStrategy: (times) => {
        if (times > 3) return null;
        return Math.min(times * 100, 2000);
      },
      maxRetriesPerRequest: null,
      enableOfflineQueue: false,
    });

    redis.on('connect', () => {
      redisAvailable = true;
      logger.info('Redis connected');
    });
    redis.on('error', (err) => {
      redisAvailable = false;
      logger.warn('Redis unavailable (falling back to memory cache)', { error: err.message });
    });
  }
  return redis;
}

export async function connectRedis(): Promise<void> {
  try {
    const client = getRedis();
    await client.connect();
    redisAvailable = true;
  } catch (error) {
    redisAvailable = false;
    logger.warn('Redis connection failed — memory caching will be used instead', {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

// In-memory cache fallback
const memoryCache = new Map<string, { value: string; expiry: number }>();

export async function getCached<T>(key: string): Promise<T | null> {
  if (redisAvailable && redis) {
    try {
      const value = await redis.get(key);
      if (!value) return null;
      return JSON.parse(value) as T;
    } catch {
      // Fallback
    }
  }

  const mem = memoryCache.get(key);
  if (mem) {
    if (Date.now() > mem.expiry) {
      memoryCache.delete(key);
      return null;
    }
    return JSON.parse(mem.value) as T;
  }
  return null;
}

export async function setCached(key: string, value: unknown, ttlSeconds = 3600): Promise<void> {
  const serialized = JSON.stringify(value);
  if (redisAvailable && redis) {
    try {
      await redis.setex(key, ttlSeconds, serialized);
      return;
    } catch {
      // Fallback
    }
  }

  memoryCache.set(key, {
    value: serialized,
    expiry: Date.now() + ttlSeconds * 1000,
  });
}

export async function deleteCached(key: string): Promise<void> {
  if (redisAvailable && redis) {
    try {
      await redis.del(key);
    } catch {
      // Fallback
    }
  }
  memoryCache.delete(key);
}
