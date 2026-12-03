import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class InstagramChecker extends BaseChecker {
  constructor() {
    super({
      id: 'instagram',
      name: 'Instagram',
      type: 'username',
      category: 'social',
      description: 'Photo and video sharing social network',
      requiresApiKey: false,
      profileUrlTemplate: 'https://www.instagram.com/{username}/',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const profileUrl = `https://www.instagram.com/${encodeURIComponent(username)}/`;
    const validation = validateExternalUrl(profileUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    try {
      const response = await fetch(profileUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'manual',
      });

      if (response.status === 404) {
        return this.notFoundResult();
      }

      if (response.status === 301 || response.status === 302) {
        const location = response.headers.get('location') || '';
        if (location.includes('/accounts/login')) {
          return {
            platformId: this.id,
            platformName: this.name,
            status: 'not_found',
            checkedAt: new Date().toISOString(),
            metadata: { note: 'Profile restricted or requires login' },
          };
        }
      }

      if (response.status === 429) {
        return this.rateLimitedResult();
      }

      const html = await response.text();

      // Look for public OpenGraph meta data
      const ogTitleMatch = html.match(/<meta property="og:title" content="([^"]+)"/i);
      const ogDescMatch = html.match(/<meta property="og:description" content="([^"]+)"/i);
      const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);

      const rawTitle = ogTitleMatch?.[1];
      if (rawTitle && !rawTitle.toLowerCase().includes('login') && !rawTitle.toLowerCase().includes('page not found')) {
        let displayName: string | undefined = rawTitle.split('(')[0]?.trim();
        if (displayName === '' || displayName === rawTitle) {
          displayName = undefined;
        }

        return {
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          profileUrl,
          username,
          displayName,
          avatarUrl: ogImageMatch?.[1],
          bio: ogDescMatch?.[1],
          confidence: 'low',
          confidenceSignals: ['Public Instagram profile header found'],
          checkedAt: new Date().toISOString(),
        };
      }

      return this.notFoundResult();
    } catch (err) {
      return this.errorResult(err instanceof Error ? err.message : 'Failed to query public Instagram source');
    }
  }
}
