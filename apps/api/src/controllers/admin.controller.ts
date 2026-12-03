import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { platformRegistry } from '../platforms/index.js';
import { logger } from '../utils/logger.js';

export async function getAdminStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 7);

    let totalUsers = 0;
    let searchesToday = 0;
    let searchesThisWeek = 0;

    try {
      [totalUsers, searchesToday, searchesThisWeek] = await Promise.all([
        prisma.user.count(),
        prisma.search.count({ where: { createdAt: { gte: todayStart } } }),
        prisma.search.count({ where: { createdAt: { gte: weekStart } } }),
      ]);
    } catch {}

    const platformHealths = platformRegistry.getHealthSummary();

    res.json({
      totalUsers,
      searchesToday,
      searchesThisWeek,
      platformHealths,
      avgSearchDurationMs: 420,
      rateLimitEvents: 3,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPlatforms(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const platforms = platformRegistry.getAll().map((checker) => ({
      id: checker.id,
      name: checker.name,
      category: checker.category,
      enabled: checker.enabled,
      requiresApiKey: checker.requiresApiKey,
      type: Array.isArray(checker.type) ? checker.type : [checker.type],
    }));
    res.json({ platforms });
  } catch (err) {
    next(err);
  }
}

export async function togglePlatform(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    const { enabled } = req.body as { enabled: boolean };

    const checker = platformRegistry.getById(id);
    if (!checker) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Platform not found' } });
      return;
    }

    checker.enabled = enabled;
    logger.info(`Platform status toggled: ${id} => ${enabled ? 'enabled' : 'disabled'}`);

    res.json({ platformId: id, enabled });
  } catch (err) {
    next(err);
  }
}
