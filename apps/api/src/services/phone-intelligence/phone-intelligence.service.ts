import type {
  AggregatedPhoneIntelligence,
  ProviderValidationResult,
  ProviderCarrierResult,
  ProviderIdentityResult,
  ProviderSocialAssociation,
} from './types.js';
import { LibPhoneNumberProvider } from './providers/libphonenumber.provider.js';
import { NumverifyProvider } from './providers/numverify.provider.js';
import { TwilioLookupProvider } from './providers/twilio-lookup.provider.js';
import { FullContactProvider } from './providers/fullcontact.provider.js';
import { WhatsAppDirectProvider } from './providers/whatsapp.provider.js';
import { TelegramMTProtoProvider } from './providers/telegram.provider.js';
import { logger } from '../../utils/logger.js';

export class PhoneIntelligenceService {
  private validationProvider = new LibPhoneNumberProvider();
  private carrierProviders = [new NumverifyProvider(), new TwilioLookupProvider()];
  private socialProviders = [
    new FullContactProvider(),
    new WhatsAppDirectProvider(),
    new TelegramMTProtoProvider(),
  ];

  async analyzePhone(e164Phone: string): Promise<AggregatedPhoneIntelligence> {
    // 1. Tier A: Validation
    const valResult = await this.validationProvider.lookup(e164Phone);
    if (!valResult.validation || !valResult.validation.isValid) {
      throw new Error('Invalid international phone number format: ' + e164Phone);
    }

    const validation: ProviderValidationResult = valResult.validation;
    let carrier: ProviderCarrierResult | undefined;
    let identity: ProviderIdentityResult | undefined;
    const socialAssociations: ProviderSocialAssociation[] = [];
    const unsupportedPlatforms: AggregatedPhoneIntelligence['unsupportedPlatforms'] = [];

    // 2. Concurrently query Carrier / Telecom Intelligence (Tier B & C)
    const carrierPromises = this.carrierProviders.map(async (provider) => {
      try {
        const res = (await provider.lookup(e164Phone)) as any;
        if (res.carrier && !carrier) {
          carrier = res.carrier;
        }
        if (res.identity && !identity) {
          identity = res.identity;
        }
      } catch (err) {
        logger.debug('Carrier provider check failed: ' + provider.name, {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    });

    // 3. Concurrently query Social-Profile Providers (Tier D)
    const socialPromises = this.socialProviders.map(async (provider) => {
      try {
        const res = await provider.lookup(e164Phone);
        if (res.socialAssociations && res.socialAssociations.length > 0) {
          socialAssociations.push(...res.socialAssociations);
        }
      } catch (err) {
        logger.debug('Social provider check failed: ' + provider.name, {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    });

    await Promise.allSettled([...carrierPromises, ...socialPromises]);

    // 4. Audit platform coverage for platforms without associations
    const foundPlatforms = new Set(socialAssociations.map((a) => a.platform));

    if (!foundPlatforms.has('facebook')) {
      unsupportedPlatforms.push({
        platform: 'Facebook',
        reason: 'Official Meta Graph API deprecated and disabled reverse phone-number lookups globally in April 2018. Direct lookup is prohibited by Meta platform policies.',
        requiredProvider: 'Authorized Third-Party OSINT Identity Graph (e.g. FULLCONTACT_API_KEY or OSINT_PHONE_API_KEY)',
      });
    }

    if (!foundPlatforms.has('telegram')) {
      unsupportedPlatforms.push({
        platform: 'Telegram',
        reason: 'Telegram does not expose a public HTTP reverse phone lookup API. Reverse phone lookup requires an authenticated MTProto client session with contact sync permissions.',
        requiredProvider: 'Authorized Telegram MTProto Session (TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_SESSION)',
      });
    }

    if (!foundPlatforms.has('instagram')) {
      unsupportedPlatforms.push({
        platform: 'Instagram',
        reason: 'Meta Graph API does not support reverse phone lookups for Instagram personal accounts.',
        requiredProvider: 'Authorized Third-Party OSINT Identity Graph',
      });
    }

    return {
      phone: e164Phone,
      validation,
      carrier,
      identity,
      socialAssociations,
      unsupportedPlatforms,
    };
  }
}

export const phoneIntelligenceService = new PhoneIntelligenceService();
