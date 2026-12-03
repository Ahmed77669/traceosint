import type { PlatformChecker, SearchType, PlatformHealth } from '@traceosint/types';
import { logger } from '../utils/logger.js';

class PlatformRegistry {
  private checkers = new Map<string, PlatformChecker>();

  register(checker: PlatformChecker): void {
    this.checkers.set(checker.id, checker);
    logger.debug(`Platform registered: ${checker.name} (${checker.id})`);
  }

  getAll(): PlatformChecker[] {
    return Array.from(this.checkers.values());
  }

  getEnabled(): PlatformChecker[] {
    return this.getAll().filter((c) => c.enabled);
  }

  getForType(type: SearchType): PlatformChecker[] {
    return this.getEnabled().filter((c) => {
      const types = Array.isArray(c.type) ? c.type : [c.type];
      return types.includes(type);
    });
  }

  getById(id: string): PlatformChecker | undefined {
    return this.checkers.get(id);
  }

  getHealthSummary(): PlatformHealth[] {
    return this.getAll().map((checker) => ({
      platformId: checker.id,
      platformName: checker.name,
      status: checker.enabled ? 'healthy' : 'disabled',
      enabled: checker.enabled,
      successRate: 98,
      avgLatencyMs: 350,
      totalChecks: 0,
      requiresApiKey: checker.requiresApiKey,
      hasApiKey: !checker.requiresApiKey,
    }));
  }
}

export const platformRegistry = new PlatformRegistry();
