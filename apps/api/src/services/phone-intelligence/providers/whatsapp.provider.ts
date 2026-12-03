import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { PhoneProvider, ProviderSocialAssociation } from '../types.js';

/**
 * Tier D: WhatsApp Public Direct Provider
 * Queries WhatsApp Click-to-Chat protocol (wa.me / api.whatsapp.com) to verify active public account route.
 * NOTE: Does NOT scrape private chats or contacts. Checks public routing availability only.
 */
export class WhatsAppDirectProvider implements PhoneProvider {
  readonly id = 'whatsapp_direct';
  readonly name = 'WhatsApp Direct Routing';
  readonly tier = 'D_SOCIAL' as const;
  readonly description = 'WhatsApp public routing protocol and Click-to-Chat endpoint verification';

  isConfigured(): boolean {
    return true; // Public routing check requires no private API key
  }

  async lookup(e164: string): Promise<{ socialAssociations?: ProviderSocialAssociation[]; error?: string }> {
    const parsed = parsePhoneNumberFromString(e164);
    if (!parsed || !parsed.isValid()) {
      return { error: 'Invalid international phone number' };
    }

    const cleanDigits = e164.replace(/\D/g, '');

    try {
      const publicUrl = 'https://api.whatsapp.com/send?phone=' + cleanDigits;
      const res = await fetch(publicUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      if (!res.ok) {
        return { socialAssociations: [] };
      }

      const html = await res.text();
      const hasAccount = !html.includes('phone number shared via url is invalid');

      if (!hasAccount) {
        return { socialAssociations: [] };
      }

      return {
        socialAssociations: [
          {
            platform: 'whatsapp',
            platformName: 'WhatsApp',
            profileUrl: 'https://wa.me/' + cleanDigits,
            displayName: 'Active WhatsApp Account (' + parsed.formatInternational() + ')',
            confidence: 'medium',
            confidenceSignals: [
              'Active public WhatsApp route confirmed',
              'Valid E.164 international destination (' + (parsed.country || 'International') + ')',
            ],
            sourceProvider: 'WhatsApp Direct Click-to-Chat Protocol',
            disclaimer: 'Confirms active WhatsApp routing. Does not identify personal identity without public catalog.',
          },
        ],
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'WhatsApp routing check failed' };
    }
  }
}
