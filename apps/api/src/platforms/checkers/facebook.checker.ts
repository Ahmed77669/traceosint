import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { config } from '@traceosint/config';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class FacebookChecker extends BaseChecker {
  constructor() {
    super({
      id: 'facebook',
      name: 'Facebook',
      type: 'username',
      category: 'social',
      description: 'Social networking platform',
      requiresApiKey: false,
      profileUrlTemplate: 'https://www.facebook.com/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const profileUrl = `https://www.facebook.com/${encodeURIComponent(username)}`;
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

      // 301/302 redirects to login or 404
      if (response.status === 404) {
        return this.notFoundResult();
      }

      if (response.status === 301 || response.status === 302) {
        const location = response.headers.get('location') || '';
        if (location.includes('/login') || location.includes('/checkpoint') || location.includes('help')) {
          // Profile cannot be queried publicly without authentication
          return {
            platformId: this.id,
            platformName: this.name,
            status: 'not_found',
            checkedAt: new Date().toISOString(),
            metadata: { note: 'Public profile restricted or requires login' },
          };
        }
      }

      if (response.status === 429) {
        return this.rateLimitedResult();
      }

      const html = await response.text();

      // Check for public profile indicators in OpenGraph tags
      const ogTitleMatch = html.match(/<meta property="og:title" content="([^"]+)"/i);
      const ogDescMatch = html.match(/<meta property="og:description" content="([^"]+)"/i);
      const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);

      const title = ogTitleMatch?.[1];
      if (title && !title.toLowerCase().includes('log in') && !title.toLowerCase().includes('facebook')) {
        const displayName = title.replace(' | Facebook', '').trim();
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
          confidenceSignals: ['Public Facebook page/profile exists'],
          checkedAt: new Date().toISOString(),
        };
      }

      return this.notFoundResult();
    } catch (err) {
      return this.errorResult(err instanceof Error ? err.message : 'Failed to query public Facebook source');
    }
  }
}
