import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class DevToChecker extends BaseChecker {
  constructor() {
    super({
      id: 'devto',
      name: 'Dev.to',
      type: 'username',
      category: 'developer',
      description: 'Developer community blogging platform',
      requiresApiKey: false,
      profileUrlTemplate: 'https://dev.to/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const apiUrl = `https://dev.to/api/users/by_username?url=${encodeURIComponent(username)}`;
    const validation = validateExternalUrl(apiUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(apiUrl, {
      headers: { 'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)' },
    });

    if (response.status === 404) return this.notFoundResult();
    if (response.status === 429) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`Dev.to API returned status ${response.status}`);

    const data = (await response.json()) as DevToUser;

    const signals = ['Same username'];
    if (data.name && data.name !== data.username) signals.push('Public display name available');
    if (data.location) signals.push('Public location listed');

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: `https://dev.to/${data.username}`,
      username: data.username,
      displayName: data.name,
      avatarUrl: data.profile_image,
      bio: data.summary ?? undefined,
      location: data.location ?? undefined,
      followers: data.followers_count,
      confidence: signals.length >= 3 ? 'medium' : 'low',
      confidenceSignals: signals,
      metadata: {
        joinedAt: data.joined_at,
        articlesCount: data.articles_count,
        twitterUsername: data.twitter_username || undefined,
        githubUsername: data.github_username || undefined,
        websiteUrl: data.website_url || undefined,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface DevToUser {
  username: string;
  name: string;
  summary: string | null;
  location: string | null;
  profile_image: string;
  followers_count: number;
  articles_count: number;
  joined_at: string;
  twitter_username: string | null;
  github_username: string | null;
  website_url: string | null;
}
