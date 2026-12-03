import { describe, it, expect } from 'vitest';
import { calculateAggregateConfidence, calculatePlatformConfidence } from '../apps/api/src/services/confidence.service';
import type { PlatformResult } from '@traceosint/types';

describe('Confidence Rating System', () => {
  it('assigns low confidence for isolated single match', () => {
    const singleResult: PlatformResult = {
      platformId: 'github',
      platformName: 'GitHub',
      status: 'found',
      username: 'john_doe',
      checkedAt: new Date().toISOString(),
    };

    const enhanced = calculatePlatformConfidence(singleResult, 'john_doe');
    expect(enhanced.confidence).toBe('low');
  });

  it('assigns higher confidence when corroborating signals overlap', () => {
    const results: PlatformResult[] = [
      {
        platformId: 'github',
        platformName: 'GitHub',
        status: 'found',
        username: 'john_doe',
        displayName: 'John Doe',
        location: 'Cairo, Egypt',
        checkedAt: new Date().toISOString(),
      },
      {
        platformId: 'devto',
        platformName: 'Dev.to',
        status: 'found',
        username: 'john_doe',
        displayName: 'John Doe',
        location: 'Cairo, Egypt',
        checkedAt: new Date().toISOString(),
      },
      {
        platformId: 'reddit',
        platformName: 'Reddit',
        status: 'found',
        username: 'john_doe',
        displayName: 'John Doe',
        checkedAt: new Date().toISOString(),
      },
    ];

    const aggregate = calculateAggregateConfidence('john_doe', results);
    expect(['medium', 'high']).toContain(aggregate.level);
    expect(aggregate.signals.length).toBeGreaterThan(0);
  });

  it('always includes disclaimer in confidence computation', () => {
    const aggregate = calculateAggregateConfidence('test', []);
    expect(aggregate.disclaimer).toBeDefined();
    expect(aggregate.disclaimer.toLowerCase()).toContain('does not prove');
  });
});
