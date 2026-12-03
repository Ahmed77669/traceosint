import { prisma } from '../lib/prisma.js';
import { getCached, setCached } from '../lib/redis.js';
import { broadcastToSearch } from './sse.service.js';
import { platformRegistry } from '../platforms/index.js';
import { calculatePlatformConfidence } from './confidence.service.js';
import { hashQuery, maskQuery } from '../utils/crypto.js';
import type { CreateSearchRequest, PlatformResult, SearchType } from '@traceosint/types';
import { config } from '@traceosint/config';
import { logger } from '../utils/logger.js';

interface InFlightSearch {
  id: string;
  cancelled: boolean;
}

export interface InMemorySearchRecord {
  id: string;
  userId?: string | null;
  queryType: SearchType;
  query: string;
  queryHash: string;
  queryDisplay: string;
  status: 'queued' | 'running' | 'completed' | 'partial' | 'failed' | 'cancelled';
  resultCount: number;
  results: any[];
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  isAnonymous: boolean;
}

const activeSearches = new Map<string, InFlightSearch>();
export const inMemorySearches = new Map<string, InMemorySearchRecord>();

export async function processSearch(
  searchId: string,
  queryType: SearchType,
  query: string,
  _enableRecursive = false,
): Promise<void> {
  const inFlight: InFlightSearch = { id: searchId, cancelled: false };
  activeSearches.set(searchId, inFlight);

  const mem = inMemorySearches.get(searchId);
  if (mem) {
    mem.status = 'running';
    mem.startedAt = new Date().toISOString();
  }

  try {
    try {
      await prisma.search.update({
        where: { id: searchId },
        data: { status: 'running', startedAt: new Date() },
      });
    } catch {}

    const checkers = platformRegistry.getForType(queryType);

    broadcastToSearch(searchId, 'search_started', {
      searchId,
      queryType,
      platformCount: checkers.length,
    });

    const startTime = Date.now();
    let resultCount = 0;

    const platformPromises = checkers.map(async (checker) => {
      if (inFlight.cancelled) return;

      broadcastToSearch(searchId, 'platform_started', {
        platformId: checker.id,
        platformName: checker.name,
      });

      const cacheKey = `cache:${checker.id}:${queryType}:${hashQuery(query)}`;
      let result: PlatformResult | null = await getCached<PlatformResult>(cacheKey);

      if (!result) {
        result = await checker.check(query);
        if (result.status !== 'error') {
          await setCached(cacheKey, result, config.search.cacheTtlSeconds);
        }
      }

      if (inFlight.cancelled) return;

      result = calculatePlatformConfidence(result, query);

      const searchResultObj = {
        id: 'res_' + Math.random().toString(36).slice(2, 10),
        searchId,
        platformId: result.platformId,
        platformName: result.platformName,
        platformCategory: (checker.category as any) || 'other',
        status: result.status,
        profileUrl: result.profileUrl,
        username: result.username,
        displayName: result.displayName,
        avatarUrl: result.avatarUrl,
        bio: result.bio,
        location: result.location,
        followers: result.followers,
        following: result.following,
        confidence: result.confidence,
        confidenceSignals: result.confidenceSignals || [],
        metadata: result.metadata || {},
        durationMs: result.durationMs,
        errorMessage: result.error,
        checkedAt: new Date(),
      };

      if (mem) {
        mem.results.push(searchResultObj);
      }

      try {
        await prisma.searchResult.create({
          data: {
            searchId,
            platformId: result.platformId,
            platformName: result.platformName,
            platformCategory: (checker.category as any) || 'other',
            status: result.status as any,
            profileUrl: result.profileUrl,
            username: result.username,
            displayName: result.displayName,
            avatarUrl: result.avatarUrl,
            bio: result.bio,
            location: result.location,
            followers: result.followers,
            following: result.following,
            confidence: result.confidence as any,
            confidenceSignals: result.confidenceSignals || [],
            metadata: (result.metadata as any) || {},
            durationMs: result.durationMs,
            errorMessage: result.error,
          },
        });
      } catch {}

      if (result.status === 'found') {
        resultCount++;
        if (mem) mem.resultCount = resultCount;
      }

      broadcastToSearch(searchId, 'platform_result', {
        ...result,
        searchResultId: searchResultObj.id,
      });
    });

    const timeoutPromise = new Promise<void>((resolve) =>
      setTimeout(async () => {
        if (!inFlight.cancelled) {
          logger.warn('Search timeout threshold reached', { searchId });
          if (mem) mem.status = 'partial';
          try {
            await prisma.search.update({
              where: { id: searchId },
              data: { status: 'partial' },
            });
          } catch {}
          broadcastToSearch(searchId, 'search_timeout', { searchId });
        }
        resolve();
      }, config.search.timeoutMs),
    );

    await Promise.race([
      Promise.allSettled(platformPromises),
      timeoutPromise,
    ]);

    const durationMs = Date.now() - startTime;

    if (!inFlight.cancelled) {
      if (mem) {
        mem.status = 'completed';
        mem.completedAt = new Date().toISOString();
        mem.resultCount = resultCount;
      }

      try {
        await prisma.search.update({
          where: { id: searchId },
          data: {
            status: 'completed',
            completedAt: new Date(),
            resultCount,
          },
        });
      } catch {}

      broadcastToSearch(searchId, 'search_completed', {
        searchId,
        status: 'completed',
        resultCount,
        durationMs,
      });
    }

    logger.info('Search completed', { searchId, resultCount, durationMs });
  } catch (err) {
    logger.error('Search execution failed', {
      searchId,
      error: err instanceof Error ? err.message : String(err),
    });

    if (mem) mem.status = 'failed';

    try {
      await prisma.search.update({
        where: { id: searchId },
        data: { status: 'failed' },
      });
    } catch {}

    broadcastToSearch(searchId, 'search_completed', {
      searchId,
      status: 'failed',
      error: 'Search execution encountered an error.',
    });
  } finally {
    activeSearches.delete(searchId);
  }
}

export async function createSearch(
  request: CreateSearchRequest,
  userId?: string,
): Promise<{ searchId: string }> {
  const { type, query, enableRecursive = false } = request;
  const queryHash = hashQuery(query);
  const queryDisplay = maskQuery(query, type);

  let searchId: string;

  try {
    const search = await prisma.search.create({
      data: {
        userId: userId || null,
        queryType: type as any,
        queryHash,
        queryDisplay,
        status: 'queued',
        isAnonymous: !userId,
        enableRecursive,
      },
    });
    searchId = search.id;
  } catch {
    searchId = 's_' + Math.random().toString(36).slice(2, 11);
  }

  // Register in memory fallback record
  inMemorySearches.set(searchId, {
    id: searchId,
    userId: userId || null,
    queryType: type,
    query,
    queryHash,
    queryDisplay,
    status: 'queued',
    resultCount: 0,
    results: [],
    createdAt: new Date().toISOString(),
    isAnonymous: !userId,
  });

  // Trigger search execution asynchronously
  setImmediate(() => {
    processSearch(searchId, type, query, enableRecursive);
  });

  return { searchId };
}

export async function cancelSearch(searchId: string, userId?: string): Promise<void> {
  const inFlight = activeSearches.get(searchId);
  if (inFlight) {
    inFlight.cancelled = true;
  }

  const mem = inMemorySearches.get(searchId);
  if (mem) {
    mem.status = 'cancelled';
    mem.completedAt = new Date().toISOString();
  }

  try {
    const search = await prisma.search.findUnique({ where: { id: searchId } });
    if (search) {
      if (userId && search.userId !== userId) throw new Error('Forbidden');
      await prisma.search.update({
        where: { id: searchId },
        data: { status: 'cancelled', completedAt: new Date() },
      });
    }
  } catch {}

  broadcastToSearch(searchId, 'search_cancelled', { searchId });
}
