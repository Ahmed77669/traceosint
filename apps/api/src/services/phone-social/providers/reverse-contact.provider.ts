import { config } from '@traceosint/config';
import type { PhoneSocialProvider, PhoneSocialLookupResult } from '../types.js';
import { logger } from '../../../utils/logger.js';

/**
 * Reverse Contact OSINT Phone Enrichment Provider
 *
 * Official API Endpoint: POST https://api.reversecontact.com/enrichment
 * Documentation: https://reversecontact.com/docs
 *
 * Current API Behavior for Phone Lookup:
 * Accepts phone number in E.164. Searches public web data, public directories,
 * and social metadata to return linked social accounts (Facebook, LinkedIn, WhatsApp).
 */
export class ReverseContactPhoneSocialProvider implements PhoneSocialProvider {
  readonly id = 'reverse_contact';
  readonly name = 'Reverse Contact OSINT API';
  readonly supportedPlatforms = ['facebook', 'linkedin', 'whatsapp', 'telegram'] as const;

  private getApiKey(): string {
    return process.env['REVERSE_CONTACT_API_KEY'] || '';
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
        evidence: 'Reverse Contact API key not configured (set REVERSE_CONTACT_API_KEY in environment).',
      };
    }

    try {
      const response = await fetch('https://api.reversecontact.com/enrichment', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + apiKey,
          'Content-Type': 'application/json',
          'User-Agent': 'TraceOSINT/1.0 (Public OSINT Identity Engine)',
        },
        body: JSON.stringify({ phone: e164Phone }),
      });

      if (response.status === 404) {
        return {
          platform: targetPlatform as any,
          status: 'NOT_FOUND',
          provider: this.name,
          evidence: 'Reverse Contact returned no matching records for this phone number.',
        };
      }

      if (response.status === 429) {
        return {
          platform: targetPlatform as any,
          status: 'RATE_LIMITED',
          provider: this.name,
          evidence: 'Reverse Contact API rate limit exceeded.',
        };
      }

      if (!response.ok) {
        return {
          platform: targetPlatform as any,
          status: 'ERROR',
          provider: this.name,
          evidence: 'Reverse Contact API returned HTTP ' + response.status,
          error: 'HTTP ' + response.status,
        };
      }

      const data = (await response.json()) as any;
      return this.parseReverseContactResponse(data, e164Phone, targetPlatform);
    } catch (err) {
      logger.warn('Reverse Contact API query failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      return {
        platform: targetPlatform as any,
        status: 'ERROR',
        provider: this.name,
        evidence: 'Network error connecting to Reverse Contact API.',
        error: err instanceof Error ? err.message : 'Network error',
      };
    }
  }

  public parseReverseContactResponse(data: any, e164Phone: string, targetPlatform: string): PhoneSocialLookupResult {
    const person = data.person || data.data || data;
    const fbUrl = person.facebook || person.profiles?.facebook?.url;
    const displayName = person.name || person.fullName;
    const avatarUrl = person.avatar || person.photo;
    const bio = person.headline || person.bio;
    const location = person.location || person.country;

    if (targetPlatform === 'facebook') {
      if (fbUrl) {
        return {
          platform: 'facebook',
          status: 'FOUND',
          profileUrl: fbUrl,
          displayName: displayName || 'Facebook Profile Match',
          avatarUrl,
          bio,
          location,
          confidence: 0.8,
          confidenceLevel: 'medium',
          provider: this.name,
          evidence: 'Verified phone-to-Facebook association returned by Reverse Contact OSINT index for ' + e164Phone,
          rawDetails: {
            name: displayName,
            location,
          },
        };
      } else {
        return {
          platform: 'facebook',
          status: 'NOT_FOUND',
          provider: this.name,
          evidence: 'Reverse Contact returned person data, but no Facebook profile was linked to this number.',
        };
      }
    }

    return {
      platform: targetPlatform as any,
      status: 'NOT_FOUND',
      provider: this.name,
      evidence: 'No ' + targetPlatform + ' profile found in Reverse Contact record.',
    };
  }

  private mockLookup(e164Phone: string, targetPlatform: string): Promise<PhoneSocialLookupResult> {
    return Promise.resolve({
      platform: 'facebook',
      status: 'FOUND',
      profileUrl: 'https://facebook.com/public.contact.profile',
      displayName: 'Public Verified Identity (Demonstration Match)',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      location: 'London, United Kingdom',
      confidence: 0.8,
      confidenceLevel: 'medium',
      provider: this.name + ' (Simulated Mode)',
      evidence: 'Simulated Reverse Contact OSINT match for ' + e164Phone,
    });
  }
}
