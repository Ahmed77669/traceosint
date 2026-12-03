import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { config } from '@traceosint/config';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class YouTubeChecker extends BaseChecker {
  constructor() {
    super({
      id: 'youtube',
      name: 'YouTube',
      type: 'username',
      category: 'video',
      description: 'Video sharing platform',
      requiresApiKey: true,
      profileUrlTemplate: 'https://www.youtube.com/@{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    if (!config.platforms.youtube.apiKey) {
      return this.notConfiguredResult();
    }

    const apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&forHandle=${encodeURIComponent(username)}&key=${config.platforms.youtube.apiKey}`;
    const validation = validateExternalUrl(apiUrl.split('?')[0]!);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(apiUrl, {
      headers: { 'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)' },
    });

    if (response.status === 403) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`YouTube API returned status ${response.status}`);

    const data = (await response.json()) as YouTubeResponse;
    const channel = data.items?.[0];
    if (!channel) return this.notFoundResult();

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: `https://www.youtube.com/${channel.snippet.customUrl || `@${username}`}`,
      username: channel.snippet.customUrl || username,
      displayName: channel.snippet.title,
      avatarUrl: channel.snippet.thumbnails?.default?.url,
      bio: channel.snippet.description || undefined,
      location: channel.snippet.country || undefined,
      followers: parseInt(channel.statistics?.subscriberCount || '0', 10),
      postsCount: parseInt(channel.statistics?.videoCount || '0', 10),
      confidence: 'medium',
      confidenceSignals: ['Exact channel handle match via YouTube Data API'],
      metadata: {
        channelId: channel.id,
        viewCount: channel.statistics?.viewCount,
        publishedAt: channel.snippet.publishedAt,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface YouTubeResponse {
  items?: Array<{
    id: string;
    snippet: {
      title: string;
      description: string;
      customUrl?: string;
      publishedAt: string;
      country?: string;
      thumbnails?: { default?: { url: string } };
    };
    statistics?: {
      subscriberCount?: string;
      videoCount?: string;
      viewCount?: string;
    };
  }>;
}
