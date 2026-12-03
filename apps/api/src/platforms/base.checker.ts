import type { PlatformResult, PlatformCategory, SearchType } from '@traceosint/types';
import { config } from '@traceosint/config';
import { logger } from '../utils/logger.js';

export interface BaseCheckerOptions {
  id: string;
  name: string;
  type: SearchType | SearchType[];
  category: PlatformCategory;
  description: string;
  requiresApiKey: boolean;
  profileUrlTemplate?: string;
}

export abstract class BaseChecker {
  public readonly id: string;
  public readonly name: string;
  public readonly type: SearchType | SearchType[];
  public readonly category: PlatformCategory;
  public readonly description: string;
  public readonly requiresApiKey: boolean;
  public readonly profileUrlTemplate?: string;
  public enabled: boolean;

  constructor(opts: BaseCheckerOptions) {
    this.id = opts.id;
    this.name = opts.name;
    this.type = opts.type;
    this.category = opts.category;
    this.description = opts.description;
    this.requiresApiKey = opts.requiresApiKey;
    this.profileUrlTemplate = opts.profileUrlTemplate;
    this.enabled = true;
  }

  protected abstract doCheck(input: string): Promise<PlatformResult>;

  async check(input: string): Promise<PlatformResult> {
    if (!this.enabled) {
      return this.disabledResult();
    }

    if (config.search.mockMode) {
      return this.mockResult(input);
    }

    const startTime = Date.now();
    const timeoutMs = config.worker.timeoutMs;

    try {
      const result = await Promise.race([
        this.doCheck(input),
        this.timeoutPromise(timeoutMs),
      ]);
      result.durationMs = Date.now() - startTime;
      return result;
    } catch (err) {
      const durationMs = Date.now() - startTime;
      logger.warn(`Platform check failed: ${this.name}`, {
        platform: this.id,
        error: err instanceof Error ? err.message : String(err),
        durationMs,
      });
      return {
        platformId: this.id,
        platformName: this.name,
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown error',
        checkedAt: new Date().toISOString(),
        durationMs,
      };
    }
  }

  private timeoutPromise(ms: number): Promise<never> {
    return new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Source check timed out after ${ms}ms`)), ms)
    );
  }

  protected notFoundResult(): PlatformResult {
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'not_found',
      checkedAt: new Date().toISOString(),
    };
  }

  protected errorResult(error: string): PlatformResult {
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'error',
      error,
      checkedAt: new Date().toISOString(),
    };
  }

  protected rateLimitedResult(): PlatformResult {
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'rate_limited',
      checkedAt: new Date().toISOString(),
    };
  }

  protected notConfiguredResult(): PlatformResult {
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'not_configured',
      checkedAt: new Date().toISOString(),
    };
  }

  private disabledResult(): PlatformResult {
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'disabled',
      checkedAt: new Date().toISOString(),
    };
  }

  protected mockResult(input: string): Promise<PlatformResult> {
    const delay = Math.floor(Math.random() * 1500) + 400;
    const isFound = ['github', 'gitlab', 'reddit', 'devto', 'steam', 'medium', 'facebook', 'instagram'].includes(this.id);

    return new Promise((resolve) => {
      setTimeout(() => {
        if (isFound) {
          const profileUrl = this.profileUrlTemplate
            ? this.profileUrlTemplate.replace('{username}', input)
            : `https://${this.id}.com/${input}`;

          resolve({
            platformId: this.id,
            platformName: this.name,
            status: 'found',
            profileUrl,
            username: input,
            displayName: `${input.charAt(0).toUpperCase() + input.slice(1)} (Public Profile)`,
            bio: `Public bio for ${input} on ${this.name}`,
            confidence: 'medium',
            confidenceSignals: ['Same username', 'Public profile exists'],
            checkedAt: new Date().toISOString(),
            durationMs: delay,
          });
        } else {
          resolve({
            platformId: this.id,
            platformName: this.name,
            status: 'not_found',
            checkedAt: new Date().toISOString(),
            durationMs: delay,
          });
        }
      }, delay);
    });
  }
}
