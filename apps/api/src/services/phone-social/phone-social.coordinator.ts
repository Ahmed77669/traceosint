import type { PhoneSocialProvider, PhoneSocialLookupResult } from './types.js';
import { FullContactPhoneSocialProvider } from './providers/fullcontact.provider.js';
import { ReverseContactPhoneSocialProvider } from './providers/reverse-contact.provider.js';
import { GenericOsintIdentityPhoneSocialProvider } from './providers/generic-osint.provider.js';
import { logger } from '../../utils/logger.js';

export class PhoneSocialCoordinator {
  private providers: PhoneSocialProvider[] = [
    new FullContactPhoneSocialProvider(),
    new ReverseContactPhoneSocialProvider(),
    new GenericOsintIdentityPhoneSocialProvider(),
  ];

  public getProviders(): PhoneSocialProvider[] {
    return this.providers;
  }

  public getConfiguredProviders(): PhoneSocialProvider[] {
    return this.providers.filter((p) => p.isConfigured());
  }

  /**
   * Search for a social profile (e.g. Facebook) given an E.164 phone number
   * using configured, authorized identity enrichment providers.
   */
  async lookupSocialByPhone(e164Phone: string, targetPlatform = 'facebook'): Promise<PhoneSocialLookupResult> {
    const configured = this.getConfiguredProviders().filter((p) =>
      p.supportedPlatforms.includes(targetPlatform as any),
    );

    // If no provider is configured:
    if (configured.length === 0) {
      return {
        platform: targetPlatform as any,
        status: 'NOT_CONFIGURED',
        provider: 'None (No OSINT Provider Configured)',
        evidence:
          'No authorized identity enrichment provider configured for ' +
          targetPlatform +
          ' phone lookup. Configure FULLCONTACT_API_KEY, REVERSE_CONTACT_API_KEY, or OSINT_IDENTITY_API_KEY.',
      };
    }

    // Query configured providers in parallel
    const promises = configured.map(async (provider) => {
      try {
        const result = await provider.lookupByPhone(e164Phone, targetPlatform);
        return result;
      } catch (err) {
        logger.warn('Provider lookup failed: ' + provider.name, {
          error: err instanceof Error ? err.message : String(err),
        });
        return {
          platform: targetPlatform as any,
          status: 'ERROR' as const,
          provider: provider.name,
          evidence: 'Provider query encountered an unexpected error.',
        };
      }
    });

    const results = await Promise.all(promises);

    // 1. Check if any provider found a match
    const match = results.find((r) => r.status === 'FOUND' && r.profileUrl);
    if (match) {
      return match;
    }

    // 2. Check if any provider was rate limited
    const rateLimited = results.find((r) => r.status === 'RATE_LIMITED');
    if (rateLimited) {
      return rateLimited;
    }

    // 3. Return NOT_FOUND if all configured providers searched with no result
    return {
      platform: targetPlatform as any,
      status: 'NOT_FOUND',
      provider: configured.map((p) => p.name).join(', '),
      evidence:
        'Searched ' +
        configured.length +
        ' configured provider(s) (' +
        configured.map((p) => p.name).join(', ') +
        '). No ' +
        targetPlatform +
        ' profile was associated with this phone number.',
    };
  }
}

export const phoneSocialCoordinator = new PhoneSocialCoordinator();
