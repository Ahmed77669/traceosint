import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { validateExternalUrl } from '../../middleware/ssrf.middleware.js';

export class SteamChecker extends BaseChecker {
  constructor() {
    super({
      id: 'steam',
      name: 'Steam',
      type: 'username',
      category: 'gaming',
      description: 'Gaming platform by Valve',
      requiresApiKey: false,
      profileUrlTemplate: 'https://steamcommunity.com/id/{username}',
    });
  }

  protected async doCheck(username: string): Promise<PlatformResult> {
    const profileUrl = `https://steamcommunity.com/id/${encodeURIComponent(username)}`;
    const xmlUrl = `${profileUrl}?xml=1`;
    const validation = validateExternalUrl(xmlUrl);
    if (!validation.valid) return this.errorResult(`Invalid URL: ${validation.reason}`);

    const response = await fetch(xmlUrl, {
      headers: { 'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)' },
    });

    if (!response.ok) return this.errorResult(`Steam returned status ${response.status}`);

    const xml = await response.text();

    if (xml.includes('<error>') || xml.includes('The specified profile could not be found')) {
      return this.notFoundResult();
    }

    const steamIdMatch = xml.match(/<steamID64>([^<]+)<\/steamID64>/);
    const nameMatch = xml.match(/<steamID>\s*<!\[CDATA\[([^\]]+)\]\]>\s*<\/steamID>/);
    const avatarMatch = xml.match(/<avatarFull>\s*<!\[CDATA\[([^\]]+)\]\]>\s*<\/avatarFull>/);
    const summaryMatch = xml.match(/<summary>\s*<!\[CDATA\[([^\]]+)\]\]>\s*<\/summary>/);
    const locationMatch = xml.match(/<location>\s*<!\[CDATA\[([^\]]+)\]\]>\s*<\/location>/);
    const privacyMatch = xml.match(/<visibilityState>([^<]+)<\/visibilityState>/);

    if (!steamIdMatch) return this.notFoundResult();

    const displayName = nameMatch?.[1]?.trim();
    const isPublic = privacyMatch?.[1] === '3';

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      profileUrl,
      username,
      displayName: displayName || undefined,
      avatarUrl: avatarMatch?.[1]?.trim(),
      bio: isPublic ? summaryMatch?.[1]?.trim() : undefined,
      location: isPublic ? locationMatch?.[1]?.trim() : undefined,
      confidence: 'low',
      confidenceSignals: ['Steam vanity URL exists'],
      metadata: {
        steamId64: steamIdMatch[1],
        isPublic,
      },
      checkedAt: new Date().toISOString(),
    };
  }
}
