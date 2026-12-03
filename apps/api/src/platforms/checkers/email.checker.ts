import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { createHash } from 'crypto';

export class EmailPublicChecker extends BaseChecker {
  constructor() {
    super({
      id: 'gravatar',
      name: 'Gravatar Public Profile',
      type: 'email',
      category: 'social',
      description: 'Public globally recognized avatar and profile associated with email hash',
      requiresApiKey: false,
      profileUrlTemplate: 'https://gravatar.com/{hash}',
    });
  }

  protected async doCheck(email: string): Promise<PlatformResult> {
    const cleanEmail = email.trim().toLowerCase();
    const hash = createHash('sha256').update(cleanEmail).digest('hex');
    const apiUrl = `https://api.gravatar.com/v3/profiles/${hash}`;

    try {
      const response = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'TraceOSINT/1.0 (Public OSINT Search Engine)',
          'Accept': 'application/json',
        },
      });

      if (response.status === 404) {
        return this.notFoundResult();
      }

      if (!response.ok) {
        return this.notFoundResult();
      }

      const data = (await response.json()) as GravatarProfile;

      return {
        platformId: this.id,
        platformName: this.name,
        status: 'found',
        profileUrl: data.profile_url || `https://gravatar.com/${hash}`,
        displayName: data.display_name || undefined,
        avatarUrl: data.avatar_url,
        bio: data.description || undefined,
        location: data.location || undefined,
        confidence: 'medium',
        confidenceSignals: ['Public Gravatar profile linked to email hash'],
        checkedAt: new Date().toISOString(),
      };
    } catch {
      return this.notFoundResult();
    }
  }
}

interface GravatarProfile {
  hash: string;
  display_name?: string;
  profile_url?: string;
  avatar_url?: string;
  description?: string;
  location?: string;
}
