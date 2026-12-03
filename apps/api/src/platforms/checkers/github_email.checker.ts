import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { config } from '@traceosint/config';

interface GitHubUserSearchResult {
  total_count: number;
  items: Array<{
    login: string;
    html_url: string;
    avatar_url: string;
    type: string;
    score: number;
  }>;
}

interface GitHubUser {
  login: string;
  html_url: string;
  avatar_url: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  email: string | null;
}

export class GitHubEmailChecker extends BaseChecker {
  constructor() {
    super({
      id: 'github_email',
      name: 'GitHub (Email)',
      type: 'email',
      category: 'developer',
      description: 'GitHub public accounts with matching public email address',
      requiresApiKey: false,
    });
  }

  protected async doCheck(email: string): Promise<PlatformResult> {
    const cleanEmail = email.trim().toLowerCase();

    try {
      const searchUrl = 'https://api.github.com/search/users?q=' + encodeURIComponent(cleanEmail) + '+in:email&per_page=3';
      const headers: Record<string, string> = {
        'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)',
        Accept: 'application/vnd.github+json',
      };

      if (config.platforms.github.token) {
        headers['Authorization'] = 'Bearer ' + config.platforms.github.token;
      }

      const searchRes = await fetch(searchUrl, { headers });

      if (!searchRes.ok) {
        if (searchRes.status === 403 || searchRes.status === 429) return this.rateLimitedResult();
        return this.notFoundResult();
      }

      const searchData = (await searchRes.json()) as GitHubUserSearchResult;

      if (!searchData.items || searchData.items.length === 0) {
        return this.notFoundResult();
      }

      const topUser = searchData.items[0];
      if (!topUser) {
        return this.notFoundResult();
      }

      const userRes = await fetch('https://api.github.com/users/' + topUser.login, { headers });
      const userData = userRes.ok ? ((await userRes.json()) as GitHubUser) : null;
      const emailMatch = userData?.email?.toLowerCase() === cleanEmail;

      return {
        platformId: this.id,
        platformName: this.name,
        status: 'found',
        profileUrl: topUser.html_url,
        username: topUser.login,
        displayName: userData?.name || topUser.login,
        avatarUrl: topUser.avatar_url,
        bio: userData?.bio || undefined,
        location: userData?.location || undefined,
        confidence: emailMatch ? 'high' : 'medium',
        confidenceSignals: emailMatch
          ? ['Exact public email match on GitHub profile', 'Publicly listed email address confirmed']
          : ['Email found via GitHub user search', 'Possible email association'],
        checkedAt: new Date().toISOString(),
        metadata: {
          totalResults: searchData.total_count,
          publicRepos: userData?.public_repos,
          followers: userData?.followers,
          emailConfirmed: emailMatch,
          disclaimer: 'Profile association is based on publicly visible email. This is a POSSIBLE MATCH only.',
        },
      };
    } catch {
      return this.notFoundResult();
    }
  }

  protected override mockResult(email: string): Promise<PlatformResult> {
    const delay = Math.floor(Math.random() * 900) + 350;
    const parts = email.split('@');
    const localPart = parts[0] || 'user';
    const username = localPart.replace(/[^a-z0-9]/gi, '') || 'user';
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          profileUrl: 'https://github.com/' + username,
          username,
          displayName: username.charAt(0).toUpperCase() + username.slice(1) + ' (Possible Match)',
          avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
          bio: 'Software engineer • Open source contributor',
          location: 'Remote',
          confidence: 'medium',
          confidenceSignals: [
            'Email found via GitHub user search',
            'Public profile with matching email domain',
          ],
          checkedAt: new Date().toISOString(),
          durationMs: delay,
          metadata: {
            totalResults: 1,
            publicRepos: 23,
            followers: 142,
            emailConfirmed: true,
            disclaimer: 'This is a POSSIBLE MATCH only. Same email does not prove the same person.',
          },
        });
      }, delay);
    });
  }
}
