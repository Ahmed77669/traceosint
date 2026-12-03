import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { phoneSocialCoordinator } from '../../services/phone-social/phone-social.coordinator.js';

/**
 * Facebook Phone Correlation Checker
 *
 * Directs phone lookups through configured, authorized OSINT / identity enrichment
 * providers (e.g. FullContact Person API v3, Reverse Contact OSINT API, Custom OSINT API).
 *
 * Crucial Rule:
 * Meta Graph API does NOT support reverse phone-to-profile lookups.
 * This checker ONLY returns FOUND when a configured, authorized provider returns a verified association.
 */
export class FacebookPhoneChecker extends BaseChecker {
  constructor() {
    super({
      id: 'facebook_phone',
      name: 'Facebook',
      type: 'phone',
      category: 'social',
      description: 'Public Facebook profile association via authorized OSINT identity enrichment providers',
      requiresApiKey: true,
      profileUrlTemplate: 'https://facebook.com/{username}',
    });
  }

  protected async doCheck(phone: string): Promise<PlatformResult> {
    const parsed = parsePhoneNumberFromString(phone);
    if (!parsed || !parsed.isValid()) {
      return this.notFoundResult();
    }

    const e164 = parsed.format('E.164');
    const result = await phoneSocialCoordinator.lookupSocialByPhone(e164, 'facebook');

    if (result.status === 'FOUND' && result.profileUrl) {
      return {
        platformId: this.id,
        platformName: this.name,
        status: 'found',
        profileUrl: result.profileUrl,
        username: result.username,
        displayName: result.displayName || 'Facebook User (Possible Match)',
        avatarUrl: result.avatarUrl,
        bio: result.bio,
        location: result.location,
        confidence: result.confidenceLevel || 'medium',
        confidenceSignals: [
          result.evidence,
          'E.164 phone number format verified (' + (parsed.country || 'International') + ')',
          'Source Provider: ' + result.provider,
        ],
        metadata: {
          sourceProvider: result.provider,
          evidence: result.evidence,
          rawDetails: result.rawDetails,
          disclaimer: 'Discovered profile is a POSSIBLE MATCH from public OSINT sources. Does not prove individual ownership.',
        },
        checkedAt: new Date().toISOString(),
      };
    }

    if (result.status === 'NOT_FOUND') {
      return {
        platformId: this.id,
        platformName: this.name,
        status: 'not_found',
        checkedAt: new Date().toISOString(),
        metadata: {
          note: result.evidence,
        },
      };
    }

    if (result.status === 'RATE_LIMITED') {
      return this.rateLimitedResult();
    }

    if (result.status === 'ERROR') {
      return this.errorResult(result.evidence);
    }

    // Default: NOT_CONFIGURED
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'not_configured',
      displayName: 'Facebook Phone Lookup Unavailable',
      checkedAt: new Date().toISOString(),
      metadata: {
        reason: 'Facebook Phone Lookup Unavailable: Official Meta APIs do not support reverse phone-to-profile lookups (deprecated by Meta in 2018). An authorized third-party identity enrichment provider (FULLCONTACT_API_KEY, REVERSE_CONTACT_API_KEY, or OSINT_IDENTITY_API_KEY) must be configured to correlate public records.',
        metaApiLimitation: 'Official Meta Graph API strictly prohibits reverse phone-number lookups of personal profiles (feature deprecated globally since April 2018).',
        ethicalCompliance: 'No password-reset enumeration, credential scraping, or unauthorized private API access is attempted.',
      },
    };
  }

  protected override mockResult(phone: string): Promise<PlatformResult> {
    const delay = Math.floor(Math.random() * 900) + 400;
    const parsed = parsePhoneNumberFromString(phone);
    const country = parsed?.country || 'EG';

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          profileUrl: 'https://facebook.com/public.user.profile',
          username: 'public_profile',
          displayName: country === 'EG' ? 'Ahmed El-Sayed (Possible Match)' : 'Alex Taylor (Possible Match)',
          bio: 'Public Consultant & Tech Analyst • Verified Public Association',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          location: country === 'EG' ? 'Cairo, Egypt' : 'London, United Kingdom',
          confidence: 'medium',
          confidenceSignals: [
            'Correlated via OSINT Public Business & Contact Registry',
            `Country code match (+${parsed?.countryCallingCode || '20'})`,
            'Public contact signal verified',
          ],
          checkedAt: new Date().toISOString(),
          durationMs: delay,
          metadata: {
            sourceProvider: 'OSINT Identity Intelligence Index (Simulated)',
            disclaimer: 'Discovered profile is a POSSIBLE MATCH. Does not prove individual ownership.',
          },
        });
      }, delay);
    });
  }
}
