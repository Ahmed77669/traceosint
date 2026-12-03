import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { config } from '@traceosint/config';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

let twitchToken: { access_token: string; expiresAt: number } | null = null;

async function getTwitchToken(): Promise<string | null> {
  const { clientId, clientSecret } = config.platforms.twitch;
  if (!clientId || !clientSecret) return null;

  if (twitchToken && Date.now() < twitchToken.expiresAt - 60000) {
    return twitchToken.access_token;
  }

  const url = 'https://id.twitch.tv/oauth2/token';
  const params = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'client_credentials',
  });

  const response = await fetch(url, { method: 'POST', body: params });
  if (!response.ok) return null;

  const data = (await response.json()) as { access_token: string; expires_in: number };
  twitchToken = {
    access_token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

export class TwitchChecker extends BaseChecker {
  constructor() {
    const { clientId, clientSecret } = config.platforms.twitch;
    super({
      id: 'twitch',
      name: 'Twitch',
      type: 'username',
      category: 'video',
      description: 'Live streaming video platform',
      requiresApiKey: true,
      profileUrlTemplate: 'https://www.twitch.tv/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const token = await getTwitchToken();
    if (!token) {
      return this.notConfiguredResult();
    }

    const apiUrl = `https://api.twitch.tv/helix/users?login=${encodeURIComponent(username)}`;
    const validation = validateExternalUrl(apiUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(apiUrl, {
      headers: {
        'Client-Id': config.platforms.twitch.clientId,
        'Authorization': `Bearer ${token}`,
      },
    });

    if (response.status === 429) return this.rateLimitedResult();
    if (!response.ok) return this.errorResult(`Twitch API returned status ${response.status}`);

    const data = (await response.json()) as { data?: TwitchUser[] };
    const user = data.data?.[0];
    if (!user) return this.notFoundResult();

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl: `https://www.twitch.tv/${user.login}`,
      username: user.login,
      displayName: user.display_name,
      avatarUrl: user.profile_image_url,
      bio: user.description || undefined,
      followers: user.view_count,
      confidence: 'medium',
      confidenceSignals: ['Exact channel match on Twitch API'],
      metadata: {
        broadcasterType: user.broadcaster_type || 'regular',
        viewCount: user.view_count,
        createdAt: user.created_at,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}

interface TwitchUser {
  login: string;
  display_name: string;
  profile_image_url: string;
  description: string;
  view_count: number;
  broadcaster_type: string;
  created_at: string;
}
