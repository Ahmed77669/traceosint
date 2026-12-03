import { config } from '@traceosint/config';
import type { PhoneSocialProvider, PhoneSocialLookupResult } from '../types.js';
import { logger } from '../../../utils/logger.js';

/**
 * FullContact Person API v3 Provider
 *
 * Official API Endpoint: POST https://api.fullcontact.com/v3/person.enrich
 * Documentation: https://docs.fullcontact.com/docs/person-overview
 *
 * Current API Behavior for Phone Lookup:
 * Accepts phone in E.164 format. FullContact cross-references its identity graph
 * of public and commercial datasets to return verified professional and social profiles
 * (including Facebook, LinkedIn, Twitter/X, GitHub).
 *
 * Note: Personal profile lookups depend on records indexed in FullContact''s identity graph.
 */
export class FullContactPhoneSocialProvider implements PhoneSocialProvider {
  readonly id = 'fullcontact';
  readonly name = 'FullContact Person API v3';
  readonly supportedPlatforms = ['facebook', 'linkedin', 'twitter', 'github'] as const;

  private getApiKey(): string {
    return process.env['FULLCONTACT_API_KEY'] || config.phoneOsint.enrichmentApiKey || '';
  }

  isConfigured(): boolean {
    return !!this.getApiKey();
  }

  async lookupByPhone(e164Phone: string, targetPlatform = 'facebook'): Promise<PhoneSocialLookupResult> {
    const apiKey = this.getApiKey();

    if (!apiKey) {
      if (config.search.mockMode) {
        return this.mockLookup(e164Phone, targetPlatform);
      }
      return {
        platform: targetPlatform as any,
        status: 'NOT_CONFIGURED',
        provider: this.name,
        evidence: 'FullContact API key not configured (set FULLCONTACT_API_KEY in environment).',
      };
    }

    try {
      const response = await fetch('https://api.fullcontact.com/v3/person.enrich', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + apiKey,
          'Content-Type': 'application/json',
          'User-Agent': 'TraceOSINT/1.0 (Public OSINT Identity Engine)',
        },
        body: JSON.stringify({
          phones: [e164Phone],
        }),
      });

      if (response.status === 404) {
        return {
          platform: targetPlatform as any,
          status: 'NOT_FOUND',
          provider: this.name,
          evidence: 'FullContact identity graph contains no matching profile for this phone number.',
        };
      }

      if (response.status === 429) {
        return {
          platform: targetPlatform as any,
          status: 'RATE_LIMITED',
          provider: this.name,
          evidence: 'FullContact API rate limit exceeded.',
        };
      }

      if (!response.ok) {
        return {
          platform: targetPlatform as any,
          status: 'ERROR',
          provider: this.name,
          evidence: 'FullContact API responded with HTTP ' + response.status,
          error: 'HTTP ' + response.status,
        };
      }

      const data = (await response.json()) as any;
      return this.parseFullContactResponse(data, e164Phone, targetPlatform);
    } catch (err) {
      logger.warn('FullContact API request failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return {
        platform: targetPlatform as any,
        status: 'ERROR',
        provider: this.name,
        evidence: 'Network error connecting to FullContact Person API.',
        error: err instanceof Error ? err.message : 'Network error',
      };
    }
  }

  /**
   * Parse FullContact v3 JSON payload and extract target social profile
   */
  public parseFullContactResponse(data: any, e164Phone: string, targetPlatform: string): PhoneSocialLookupResult {
    const fullName = data.fullName || (data.details?.name?.given ? data.details.name.given + ' ' + (data.details.name.family || '') : undefined);
    const avatarUrl = data.avatar || data.details?.photos?.[0]?.url;
    const bio = data.bio || data.details?.bio?.value;
    const location = data.location || (data.details?.locations?.[0]?.city ? data.details.locations[0].city + ', ' + data.details.locations[0].country : undefined);

    let fbProfileUrl: string | undefined;
    let fbUsername: string | undefined;

    // 1. Check top-level facebook field
    if (typeof data.facebook === 'string' && data.facebook.trim()) {
      fbProfileUrl = data.facebook;
    }

    // 2. Check details.profiles map or array
    const profiles = data.details?.profiles;
    if (profiles) {
      if (typeof profiles === 'object' && !Array.isArray(profiles)) {
        if (profiles.facebook) {
          fbProfileUrl = profiles.facebook.url || fbProfileUrl;
          fbUsername = profiles.facebook.username || fbUsername;
        }
      } else if (Array.isArray(profiles)) {
        for (const p of profiles) {
          const service = String(p.service || p.network || '').toLowerCase();
          if (service === targetPlatform || service.includes(targetPlatform)) {
            fbProfileUrl = p.url || fbProfileUrl;
            fbUsername = p.username || fbUsername;
            break;
          }
        }
      }
    }

    if (targetPlatform === 'facebook') {
      if (fbProfileUrl) {
        return {
          platform: 'facebook',
          status: 'FOUND',
          profileUrl: fbProfileUrl,
          username: fbUsername,
          displayName: fullName || 'Facebook User (Possible Match)',
          avatarUrl,
          bio,
          location,
          confidence: 0.85,
          confidenceLevel: 'medium',
          provider: this.name,
          evidence: 'Verified phone-to-Facebook profile correlation returned by FullContact Person Identity Graph for ' + e164Phone,
          rawDetails: {
            fullName,
            location,
            age: data.age,
            gender: data.gender,
          },
        };
      } else {
        return {
          platform: 'facebook',
          status: 'NOT_FOUND',
          provider: this.name,
          evidence: 'FullContact returned identity data for this phone number, but no Facebook profile was associated in the record.',
          rawDetails: {
            fullName,
            location,
          },
        };
      }
    }

    return {
      platform: targetPlatform as any,
      status: 'NOT_FOUND',
      provider: this.name,
      evidence: 'No ' + targetPlatform + ' profile found in FullContact record.',
    };
  }

  private mockLookup(e164Phone: string, targetPlatform: string): Promise<PhoneSocialLookupResult> {
    return Promise.resolve({
      platform: 'facebook',
      status: 'FOUND',
      profileUrl: 'https://facebook.com/public.contact.profile',
      username: 'public.contact.profile',
      displayName: 'Public Verified Identity (Demonstration Match)',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      bio: 'Public Consultant & Tech Analyst • Verified Business Profile',
      location: 'Cairo, Egypt',
      confidence: 0.8,
      confidenceLevel: 'medium',
      provider: this.name + ' (Simulated Mode)',
      evidence: 'Simulated FullContact Identity Graph match for ' + e164Phone + '. Real lookup requires valid FULLCONTACT_API_KEY.',
    });
  }
}
