import { config } from '@traceosint/config';
import type { PhoneSocialProvider, PhoneSocialLookupResult } from '../types.js';
import { logger } from '../../../utils/logger.js';

/**
 * Generic OSINT Identity API Provider
 *
 * Allows connecting any authorized custom OSINT / data enrichment REST endpoint
 * by setting OSINT_IDENTITY_API_URL and OSINT_IDENTITY_API_KEY.
 */
export class GenericOsintIdentityPhoneSocialProvider implements PhoneSocialProvider {
  readonly id = 'generic_osint';
  readonly name = 'Custom OSINT Identity Provider';
  readonly supportedPlatforms = ['facebook', 'telegram', 'whatsapp', 'instagram', 'linkedin', 'github', 'twitter'] as const;

  private getApiUrl(): string {
    return process.env['OSINT_IDENTITY_API_URL'] || config.phoneOsint.enrichmentApiUrl || '';
  }

  private getApiKey(): string {
    return process.env['OSINT_IDENTITY_API_KEY'] || config.phoneOsint.enrichmentApiKey || '';
  }

  isConfigured(): boolean {
    return !!(this.getApiUrl() && this.getApiKey());
  }

  async lookupByPhone(e164Phone: string, targetPlatform = 'facebook'): Promise<PhoneSocialLookupResult> {
    const url = this.getApiUrl();
    const key = this.getApiKey();

    if (!url || !key) {
      if (config.search.mockMode) {
        return this.mockLookup(e164Phone, targetPlatform);
      }
      return {
        platform: targetPlatform as any,
        status: 'NOT_CONFIGURED',
        provider: this.name,
        evidence: 'Generic OSINT API not configured (set OSINT_IDENTITY_API_URL and OSINT_IDENTITY_API_KEY).',
      };
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + key,
          'Content-Type': 'application/json',
          'User-Agent': 'TraceOSINT/1.0 (Public OSINT Identity Engine)',
        },
        body: JSON.stringify({ phone: e164Phone, platform: targetPlatform }),
      });

      if (response.status === 404) {
        return {
          platform: targetPlatform as any,
          status: 'NOT_FOUND',
          provider: this.name,
          evidence: 'No record found in OSINT identity provider for this phone number.',
        };
      }

      if (response.status === 429) {
        return {
          platform: targetPlatform as any,
          status: 'RATE_LIMITED',
          provider: this.name,
          evidence: 'OSINT provider rate limit reached.',
        };
      }

      if (!response.ok) {
        return {
          platform: targetPlatform as any,
          status: 'ERROR',
          provider: this.name,
          evidence: 'OSINT provider returned HTTP ' + response.status,
          error: 'HTTP ' + response.status,
        };
      }

      const data = (await response.json()) as any;
      const profileUrl = data.profileUrl || data.url || data.profiles?.[targetPlatform]?.url || data[targetPlatform];

      if (profileUrl) {
        return {
          platform: targetPlatform as any,
          status: 'FOUND',
          profileUrl,
          username: data.username || data.profiles?.[targetPlatform]?.username,
          displayName: data.name || data.fullName,
          avatarUrl: data.avatar || data.avatarUrl,
          bio: data.bio,
          confidence: data.confidence || 0.8,
          confidenceLevel: data.confidence >= 0.8 ? 'high' : 'medium',
          provider: data.provider || this.name,
          evidence: data.evidence || ('Verified ' + targetPlatform + ' profile returned by custom OSINT provider for ' + e164Phone),
          rawDetails: data,
        };
      }

      return {
        platform: targetPlatform as any,
        status: 'NOT_FOUND',
        provider: this.name,
        evidence: 'OSINT provider returned data, but no ' + targetPlatform + ' profile was associated.',
      };
    } catch (err) {
      logger.warn('Generic OSINT provider request failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return {
        platform: targetPlatform as any,
        status: 'ERROR',
        provider: this.name,
        evidence: 'Network error connecting to custom OSINT provider.',
        error: err instanceof Error ? err.message : 'Network error',
      };
    }
  }

  private mockLookup(e164Phone: string, targetPlatform: string): Promise<PhoneSocialLookupResult> {
    return Promise.resolve({
      platform: targetPlatform as any,
      status: 'FOUND',
      profileUrl: 'https://' + targetPlatform + '.com/public.contact.profile',
      displayName: 'Public Identity (Demonstration Match)',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      confidence: 0.8,
      confidenceLevel: 'medium',
      provider: this.name + ' (Simulated)',
      evidence: 'Simulated OSINT identity match for ' + e164Phone,
    });
  }
}
