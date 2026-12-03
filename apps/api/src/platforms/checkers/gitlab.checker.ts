import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class GitLabChecker extends BaseChecker {
  constructor() {
    super({
      id: 'gitlab',
      name: 'GitLab',
      type: 'username',
      category: 'developer',
      description: 'DevOps and code collaboration platform',
      requiresApiKey: false,
      profileUrlTemplate: 'https://gitlab.com/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const apiUrl = `https://gitlab.com/api/v4/users?username=${encodeURIComponent(username)}`;
    const validation = validateExternalUrl(apiUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(apiUrl, {
      headers: { 'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)' },
    });

    if (response.status === 429) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`GitLab API returned status ${response.status}`);

    const users = (await response.json()) as GitLabUser[];
    const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());

    if (!user) return this.notFoundResult();

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: user.web_url,
      username: user.username,
      displayName: user.name,
      avatarUrl: user.avatar_url,
      bio: user.bio ?? undefined,
      location: user.location ?? undefined,
      confidence: 'medium',
      confidenceSignals: ['Same username', 'Exact match from public GitLab API'],
      metadata: {
        publicEmail: user.public_email || undefined,
        jobTitle: user.job_title || undefined,
        organization: user.organization || undefined,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface GitLabUser {
  username: string;
  name: string;
  web_url: string;
  avatar_url: string;
  bio: string | null;
  location: string | null;
  public_email: string | null;
  job_title: string | null;
  organization: string | null;
}
