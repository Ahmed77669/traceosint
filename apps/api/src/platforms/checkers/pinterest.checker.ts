import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class PinterestChecker extends BaseChecker {
  constructor() {
    super({
      id: 'pinterest',
      name: 'Pinterest',
      type: 'username',
      category: 'social',
      description: 'Visual discovery engine',
      requiresApiKey: false,
      profileUrlTemplate: 'https://www.pinterest.com/{username}/',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const profileUrl = `https://www.pinterest.com/${encodeURIComponent(username)}/`;
    const validation = validateExternalUrl(profileUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(profileUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html',
      },
      redirect: 'manual',
    });

    if (response.status === 404 || response.status === 301 || response.status === 302) {
      return this.notFoundResult();
    }
    if (response.status === 429) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`Pinterest returned status ${response.status}`);

    const html = await response.text();

    if (html.includes('"@type":"ProfilePage"') || html.includes('pinterestapp:home')) {
      const ogTitleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);
      const ogDescMatch = html.match(/<meta property="og:description" content="([^"]+)"/);
      const ogImageMatch = html.match(/<meta property="og:image" content="([^"]+)"/);

      const displayName = ogTitleMatch?.[1]?.replace(' | Pinterest', '').trim();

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
        confidenceSignals: ['Public Pinterest profile exists'],
        checkedAt: new Date().toISOString(),
      };
    }

    return this.notFoundResult();
  }
}
