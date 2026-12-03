import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { config } from '@traceosint/config';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class GitHubChecker extends BaseChecker {
  constructor() {
    super({
      id: 'github',
      name: 'GitHub',
      type: 'username',
      category: 'developer',
      description: 'Software development platform',
      requiresApiKey: false,
      profileUrlTemplate: 'https://github.com/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const apiUrl = `https://api.github.com/users/${encodeURIComponent(username)}`;
    const validation = validateExternalUrl(apiUrl);
    if (!validation.valid) {
      return this.errorResult(`Invalid URL: ${validation.reason}`);
    }

    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)',
    };
    if (config.platforms.github.token) {
      headers['Authorization'] = `Bearer ${config.platforms.github.token}`;
    }

    const response = await fetch(apiUrl, { headers });

    if (response.status === 404) {
      return this.notFoundResult();
    }

    if (response.status === 403 || response.status === 429) {
      return this.rateLimitedResult();
    }

    if (!response.ok) {
      return this.errorResult(`GitHub API returned status ${response.status}`);
    }

    const data = (await response.json()) as GitHubUser;

    const signals: string[] = ['Same username'];
    if (data.name) signals.push('Public display name available');
    if (data.blog) signals.push('Public website linked');

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: data.html_url,
      username: data.login,
      displayName: data.name ?? undefined,
      avatarUrl: data.avatar_url,
      bio: data.bio ?? undefined,
      location: data.location ?? undefined,
      followers: data.followers,
      following: data.following,
      confidence: signals.length >= 3 ? 'medium' : 'low',
      confidenceSignals: signals,
      metadata: {
        publicRepos: data.public_repos,
        publicGists: data.public_gists,
        blog: data.blog || undefined,
        company: data.company || undefined,
        joinedAt: data.created_at,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface GitHubUser {
  login: string;
  html_url: string;
  avatar_url: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  blog: string | null;
  company: string | null;
  followers: number;
  following: number;
  public_repos: number;
  public_gists: number;
  created_at: string;
}
