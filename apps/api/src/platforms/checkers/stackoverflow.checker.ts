import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class StackOverflowChecker extends BaseChecker {
  constructor() {
    super({
      id: 'stackoverflow',
      name: 'Stack Overflow',
      type: 'username',
      category: 'developer',
      description: 'Developer knowledge-sharing community',
      requiresApiKey: false,
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const apiUrl = `https://api.stackexchange.com/2.3/users?inname=${encodeURIComponent(username)}&site=stackoverflow&order=desc&sort=reputation&pagesize=5`;
    const validation = validateExternalUrl(apiUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(apiUrl, {
      headers: { 'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)' },
    });

    if (response.status === 429) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`Stack Exchange returned status ${response.status}`);

    const data = (await response.json()) as StackOverflowResponse;
    const user = data.items?.find(
      (u) => u.display_name.toLowerCase() === username.toLowerCase()
    ) || data.items?.[0];

    if (!user) return this.notFoundResult();

    const isExact = user.display_name.toLowerCase() === username.toLowerCase();

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: user.link,
      username: user.display_name,
      displayName: user.display_name,
      avatarUrl: user.profile_image,
      location: user.location ?? undefined,
      confidence: isExact ? 'medium' : 'low',
      confidenceSignals: isExact ? ['Exact match on Stack Overflow'] : ['Similar username match'],
      metadata: {
        reputation: user.reputation,
        goldBadges: user.badge_counts?.gold,
        silverBadges: user.badge_counts?.silver,
        bronzeBadges: user.badge_counts?.bronze,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface SOUser {
  user_id: number;
  display_name: string;
  profile_image: string;
  link: string;
  location?: string;
  reputation: number;
  badge_counts?: { gold: number; silver: number; bronze: number };
}

interface StackOverflowResponse {
  items?: SOUser[];
}
