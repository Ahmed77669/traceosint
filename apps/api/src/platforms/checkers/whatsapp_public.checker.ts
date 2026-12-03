import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

export class WhatsAppPublicChecker extends BaseChecker {
  constructor() {
    super({
      id: 'whatsapp',
      name: 'WhatsApp Business',
      type: 'phone',
      category: 'social',
      description: 'Public WhatsApp Business catalog and profile metadata',
      requiresApiKey: false,
    });
  }

  protected async doCheck(phone: string): Promise<PlatformResult> {
    const parsed = parsePhoneNumberFromString(phone);
    if (!parsed || !parsed.isValid()) return this.notFoundResult();

    const e164 = parsed.format('E.164');
    const cleanDigits = e164.replace(/\D/g, '');

    // Public WhatsApp Click-to-Chat / Business endpoint check
    try {
      const publicUrl = `https://api.whatsapp.com/send?phone=${cleanDigits}`;
      const res = await fetch(publicUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      if (res.ok) {
        const html = await res.text();
        const titleMatch = html.match(/<title>(.*?)<\/title>/i);
        const hasAccount = !html.includes('phone number shared via url is invalid');

        if (hasAccount) {
          return {
            platformId: this.id,
            platformName: this.name,
            status: 'found',
            profileUrl: `https://wa.me/${cleanDigits}`,
            displayName: `WhatsApp Account (${parsed.formatInternational()})`,
            confidence: 'low',
            confidenceSignals: ['Active public WhatsApp route', 'Verified international number format'],
            metadata: {
              international: parsed.formatInternational(),
              country: parsed.country,
            },
            checkedAt: new Date().toISOString(),
          };
        }
      }
      return this.notFoundResult();
    } catch {
      return this.notFoundResult();
    }
  }

  protected override mockResult(phone: string): Promise<PlatformResult> {
    const delay = Math.floor(Math.random() * 800) + 300;
    const parsed = parsePhoneNumberFromString(phone);
    const clean = (parsed?.format('E.164') || phone).replace(/\D/g, '');

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          profileUrl: `https://wa.me/${clean}`,
          displayName: 'Public WhatsApp Verified Business Profile',
          bio: 'Verified business account. Public catalog and support contact available.',
          location: parsed?.country || 'International',
          confidence: 'medium',
          confidenceSignals: ['Public WhatsApp routing confirmed', 'Business catalog active'],
          checkedAt: new Date().toISOString(),
          durationMs: delay,
        });
      }, delay);
    });
  }
}
