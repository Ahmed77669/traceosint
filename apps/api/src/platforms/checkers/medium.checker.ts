import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class MediumChecker extends BaseChecker {
  constructor() {
    super({
      id: 'medium',
      name: 'Medium',
      type: 'username',
      category: 'professional',
      description: 'Online publishing platform',
      requiresApiKey: false,
      profileUrlTemplate: 'https://medium.com/@{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const profileUrl = `https://medium.com/@${encodeURIComponent(username)}`;
    const feedUrl = `https://medium.com/feed/@${encodeURIComponent(username)}`;
    const validation = validateExternalUrl(feedUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)',
        'Accept': 'application/rss+xml, application/xml, text/xml',
      },
    });

    if (response.status === 404) return this.notFoundResult();
    if (response.status === 429) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`Medium returned status ${response.status}`);

    const xml = await response.text();

    const titleMatch = xml.match(/<title[^>]*>\s*([^<]+?)\s*(?:&#8211;|–|-)\s*Medium\s*<\/title>/i);
    const descMatch = xml.match(/<description[^>]*>\s*([^<]+?)\s*<\/description>/i);
    const imageMatch = xml.match(/<image[\s\S]*?<url[^>]*>([^<]+)<\/url>/i);

    const displayName = titleMatch?.[1]?.trim();

    if (!displayName || displayName.toLowerCase() === 'medium') {
      return this.notFoundResult();
    }

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl,
      username,
      displayName,
      bio: descMatch?.[1]?.trim(),
      avatarUrl: imageMatch?.[1]?.trim(),
      confidence: 'low',
      confidenceSignals: ['Public Medium RSS feed found'],
      checkedAt: new Date().toISOString(),
    };
  }
}
