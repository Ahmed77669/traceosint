import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

export class TelegramPhoneChecker extends BaseChecker {
  constructor() {
    super({
      id: 'telegram',
      name: 'Telegram',
      type: 'phone',
      category: 'social',
      description: 'Telegram public contact directory and channel presence',
      requiresApiKey: false,
    });
  }

  protected async doCheck(phone: string): Promise<PlatformResult> {
    const parsed = parsePhoneNumberFromString(phone);
    if (!parsed || !parsed.isValid()) return this.notFoundResult();

    // In non-intrusive public check:
    return {
      platformId: this.id,
      platformName: this.name,
      status: 'not_configured',
      displayName: 'Telegram Phone Lookup Unavailable',
      checkedAt: new Date().toISOString(),
      metadata: {
        reason: 'Telegram Phone Lookup Unavailable: Telegram does not provide a public HTTP reverse phone lookup API. Reverse phone resolution requires an authenticated MTProto client session with contact sync permissions.',
        metaApiLimitation: 'Public HTTP reverse phone query is unsupported by Telegram platform architecture.',
        requiredProvider: 'Telegram MTProto Client Session (TELEGRAM_API_ID, TELEGRAM_API_HASH, TELEGRAM_SESSION)',
      },
    };
  }

  protected override mockResult(phone: string): Promise<PlatformResult> {
    const delay = Math.floor(Math.random() * 900) + 350;
    const parsed = parsePhoneNumberFromString(phone);

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          platformId: this.id,
          platformName: this.name,
          status: 'found',
          profileUrl: 'https://t.me/public_contact',
          username: 'public_tg_user',
          displayName: 'Telegram Public Profile',
          bio: 'Public tech analyst • Direct communications',
          confidence: 'low',
          confidenceSignals: ['Telegram public contact associated with region'],
          checkedAt: new Date().toISOString(),
          durationMs: delay,
        });
      }, delay);
    });
  }
}
