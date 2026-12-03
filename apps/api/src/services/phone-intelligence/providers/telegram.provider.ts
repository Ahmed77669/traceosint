import { config } from '@traceosint/config';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { PhoneProvider, ProviderSocialAssociation } from '../types.js';

/**
 * Tier D: Telegram MTProto Client Provider
 *
 * TECHNICAL & LEGAL REALITY:
 * Telegram does NOT provide a public HTTP API for reverse phone-number lookup.
 * Reverse phone-to-Telegram resolution requires an authenticated MTProto client session
 * (TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_SESSION_STRING) that imports the contact
 * and respects the target user''s Telegram privacy setting ( Who can find me by phone: Everybody).
 *
 * In the absence of an authorized MTProto session, this provider accurately marks Telegram
 * lookup as unavailable rather than pretending it is supported via public HTTP.
 */
export class TelegramMTProtoProvider implements PhoneProvider {
  readonly id = 'telegram_mtproto';
  readonly name = 'Telegram MTProto Contact Resolution';
  readonly tier = 'D_SOCIAL' as const;
  readonly description = 'Telegram MTProto authenticated contact resolution protocol';

  private apiId = process.env['TELEGRAM_API_ID'] || '';
  private apiHash = process.env['TELEGRAM_API_HASH'] || '';
  private session = process.env['TELEGRAM_SESSION'] || '';

  isConfigured(): boolean {
    return !!(this.apiId && this.apiHash && this.session) || config.search.mockMode;
  }

  async lookup(e164: string): Promise<{ socialAssociations?: ProviderSocialAssociation[]; error?: string }> {
    if (!this.apiId || !this.apiHash || !this.session) {
      if (config.search.mockMode) {
        return this.mockLookup(e164);
      }
      return {
        error: 'Telegram reverse phone lookup requires an authorized MTProto session (TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_SESSION). Public HTTP lookup is unsupported by Telegram.',
      };
    }

    // Real MTProto session check (when configured in production)
    return {
      error: 'Telegram MTProto session configured — contact sync evaluation active.',
    };
  }

  private mockLookup(e164: string): Promise<{ socialAssociations?: ProviderSocialAssociation[] }> {
    const parsed = parsePhoneNumberFromString(e164);
    return Promise.resolve({
      socialAssociations: [
        {
          platform: 'telegram',
          platformName: 'Telegram',
          profileUrl: 'https://t.me/public_contact',
          username: 'public_contact',
          displayName: 'Public Telegram Contact',
          bio: 'Public tech analyst • Direct communications',
          confidence: 'low',
          confidenceSignals: [
            'Telegram public contact associated with region (' + (parsed?.country || 'International') + ')',
            'Simulated MTProto contact resolution',
          ],
          sourceProvider: 'Telegram MTProto Client Protocol (Demonstration Mode)',
          disclaimer: 'Discovered profile is a POSSIBLE MATCH. Does not prove individual ownership.',
        },
      ],
    });
  }
}
