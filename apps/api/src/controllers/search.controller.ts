import type { Request, Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';
import { createSearch, cancelSearch, inMemorySearches } from '../services/search.service.js';
import { addSSEClient } from '../services/sse.service.js';
import { prisma } from '../lib/prisma.js';
import { createSearchSchema, normalizeUsername, normalizeEmail, normalizePhone } from '@traceosint/validation';
import { NotFoundError, ForbiddenError, ValidationError } from '../utils/errors.js';

export async function startSearch(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createSearchSchema.parse(req.body);
    let normalizedQuery = parsed.query;

    if (parsed.type === 'username') {
      normalizedQuery = normalizeUsername(parsed.query);
    } else if (parsed.type === 'email') {
      normalizedQuery = normalizeEmail(parsed.query);
    } else if (parsed.type === 'phone') {
      const phone = normalizePhone(parsed.query);
      if (!phone) {
        throw new ValidationError('Invalid international phone number format');
      }
      normalizedQuery = phone;
    }

    const { searchId } = await createSearch({
      type: parsed.type,
      query: normalizedQuery,
      enableRecursive: parsed.enableRecursive,
    }, req.user?.id);

    res.status(202).json({ searchId, status: 'started' });
  } catch (err) {
    next(err);
  }
}

export async function getSearch(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    
    let search = await prisma.search.findUnique({
      where: { id },
      include: { results: true },
    }).catch(() => null);

    if (!search) {
      const mem = inMemorySearches.get(id);
      if (mem) {
        search = {
          id: mem.id,
          userId: mem.userId || null,
          queryType: mem.queryType as any,
          queryHash: mem.queryHash,
          queryDisplay: mem.queryDisplay,
          status: mem.status as any,
          isAnonymous: mem.isAnonymous,
          enableRecursive: false,
          resultCount: mem.resultCount,
          startedAt: mem.startedAt ? new Date(mem.startedAt) : null,
          completedAt: mem.completedAt ? new Date(mem.completedAt) : null,
          createdAt: new Date(mem.createdAt),
          updatedAt: new Date(),
          results: mem.results,
        } as any;
      }
    }

    if (!search) throw new NotFoundError('Search');

    if (search.userId && search.userId !== req.user?.id) {
      throw new ForbiddenError();
    }

    res.json({ search });
  } catch (err) {
    next(err);
  }
}

export async function streamSearchEvents(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    addSSEClient(id, res);
  } catch (err) {
    next(err);
  }
}

export async function cancelSearchRequest(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    await cancelSearch(id, req.user?.id);
    res.json({ message: 'Search cancelled' });
  } catch (err) {
    next(err);
  }
}

export async function getHistory(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.id;
    let searches = await prisma.search.findMany({
      where: userId ? { userId } : {},
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        queryType: true,
        queryDisplay: true,
        status: true,
        resultCount: true,
        createdAt: true,
        startedAt: true,
        completedAt: true,
      },
    }).catch(() => []);

    if (searches.length === 0 && inMemorySearches.size > 0) {
      searches = Array.from(inMemorySearches.values()).map((m) => ({
        id: m.id,
        queryType: m.queryType as any,
        queryDisplay: m.queryDisplay,
        status: m.status as any,
        resultCount: m.resultCount,
        createdAt: new Date(m.createdAt),
        startedAt: m.startedAt ? new Date(m.startedAt) : null,
        completedAt: m.completedAt ? new Date(m.completedAt) : null,
      })) as any;
    }

    res.json({ searches });
  } catch (err) {
    next(err);
  }
}

export async function deleteHistory(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.id;
    const { id } = req.params as { id: string };

    inMemorySearches.delete(id);
    await prisma.search.delete({ where: { id } }).catch(() => {});
    res.json({ message: 'History record deleted' });
  } catch (err) {
    next(err);
  }
}

export async function getSavedResults(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.id;
    const saved = await prisma.savedResult.findMany({
      where: userId ? { userId } : {},
      include: { searchResult: true },
      orderBy: { createdAt: 'desc' },
    }).catch(() => []);

    res.json({ saved });
  } catch (err) {
    next(err);
  }
}

export async function saveResult(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user?.id || 'anonymous';
    const { searchResultId, notes } = req.body as { searchResultId: string; notes?: string };

    let saved = await prisma.savedResult.upsert({
      where: { userId_searchResultId: { userId, searchResultId } },
      create: { userId, searchResultId, notes },
      update: { notes },
    }).catch(() => null);

    if (!saved) {
      saved = {
        id: 'sav_' + Math.random().toString(36).slice(2, 10),
        userId,
        searchResultId,
        notes: notes || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any;
    }

    res.status(201).json({ saved });
  } catch (err) {
    next(err);
  }
}

export async function deleteSavedResult(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    await prisma.savedResult.delete({ where: { id } }).catch(() => {});
    res.json({ message: 'Saved result deleted' });
  } catch (err) {
    next(err);
  }
}

export async function exportResults(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params as { id: string };
    const format = (req.query['format'] as string) || 'json';

    let search = await prisma.search.findUnique({
      where: { id },
      include: { results: true },
    }).catch(() => null);

    if (!search) {
      const mem = inMemorySearches.get(id);
      if (mem) {
        search = {
          id: mem.id,
          queryType: mem.queryType,
          queryDisplay: mem.queryDisplay,
          status: mem.status,
          resultCount: mem.resultCount,
          createdAt: new Date(mem.createdAt),
          results: mem.results,
        } as any;
      }
    }

    if (!search) throw new NotFoundError('Search');

    if (format === 'csv') {
      const headers = ['Platform', 'Status', 'Username', 'Display Name', 'Profile URL', 'Confidence', 'Checked At'];
      const rows = search.results.map((r: any) => [
        r.platformName,
        r.status,
        r.username || '',
        r.displayName || '',
        r.profileUrl || '',
        r.confidence || '',
        r.checkedAt ? new Date(r.checkedAt).toISOString() : new Date().toISOString(),
      ]);

      const csv = [headers, ...rows]
        .map((row) => row.map((cell: any) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="traceosint-results-${id}.csv"`);
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="traceosint-results-${id}.json"`);
      res.json({
        exportedAt: new Date().toISOString(),
        disclaimer:
          'TraceOSINT searches publicly accessible sources. Discovered profiles are POSSIBLE MATCHES and should be independently verified.',
        search: {
          id: search.id,
          queryType: search.queryType,
          queryDisplay: search.queryDisplay,
          status: search.status,
          resultCount: search.resultCount,
          createdAt: search.createdAt,
        },
        results: search.results,
      });
    }
  } catch (err) {
    next(err);
  }
}
