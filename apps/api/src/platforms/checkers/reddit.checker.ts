import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class RedditChecker extends BaseChecker {
  constructor() {
    super({
      id: 'reddit',
      name: 'Reddit',
      type: 'username',
      category: 'social',
      description: 'Online community and discussion network',
      requiresApiKey: false,
      profileUrlTemplate: 'https://www.reddit.com/user/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const apiUrl = `https://www.reddit.com/user/${encodeURIComponent(username)}/about.json`;
    const validation = validateExternalUrl(apiUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(apiUrl, {
      headers: {
        'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine; contact: public@traceosint.local)',
        'Accept': 'application/json',
      },
    });

    if (response.status === 404) return this.notFoundResult();
    if (response.status === 429) return this.rateLimitedResult();
    if (response.status === 403) {
      return {
        platformId: this.id,
        platformName: this.name,
        status: 'not_found',
        checkedAt: new Date().toISOString(),
        metadata: { note: 'Account may be suspended or private' },
      };
    }
    if (!response.ok) return this.errorResult(`Reddit returned status ${response.status}`);

    const body = (await response.json()) as { data?: RedditAbout };
    const data = body.data;
    if (!data) return this.notFoundResult();

    const signals = ['Same username'];
    if (data.subreddit?.public_description) signals.push('Public profile description');

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: `https://www.reddit.com/user/${data.name}`,
      username: data.name,
      displayName: data.subreddit?.title || data.name,
      avatarUrl: data.icon_img ? data.icon_img.split('?')[0] : undefined,
      bio: data.subreddit?.public_description || undefined,
      followers: data.subreddit?.subscribers || undefined,
      confidence: 'medium',
      confidenceSignals: signals,
      metadata: {
        totalKarma: data.total_karma,
        linkKarma: data.link_karma,
        commentKarma: data.comment_karma,
        isVerified: data.verified,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface RedditAbout {
  name: string;
  icon_img: string;
  total_karma: number;
  link_karma: number;
  comment_karma: number;
  verified: boolean;
  subreddit?: {
    title: string;
    public_description: string;
    subscribers: number;
  };
}
