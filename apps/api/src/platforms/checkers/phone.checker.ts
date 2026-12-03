import { BaseChecker } from '../base.checker.js';
import type { PlatformResult } from '@traceosint/types';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

export class PhonePublicChecker extends BaseChecker {
  constructor() {
    super({
      id: 'telecom_e164',
      name: 'International E.164 Registry',
      type: 'phone',
      category: 'other',
      description: 'Canonical international telecom country & prefix analysis',
      requiresApiKey: false,
    });
  }

  protected async doCheck(phone: string): Promise<PlatformResult> {
    const parsed = parsePhoneNumberFromString(phone.trim());

    if (!parsed || !parsed.isValid()) {
      return this.notFoundResult();
    }

    const country = parsed.country;
    const national = parsed.formatNational();
    const international = parsed.formatInternational();

    return {
      platformId: this.id,
      platformName: this.name,
      status: 'found',
      displayName: `Canonical: ${international}`,
      location: country ? `Country Code: ${country}` : undefined,
      confidence: 'low',
      confidenceSignals: ['Valid E.164 format', 'Verified country calling code'],
      metadata: {
        country,
        countryCallingCode: parsed.countryCallingCode,
        nationalNumber: parsed.nationalNumber,
        formatNational: national,
        formatInternational: international,
        note: 'No non-public data broker queried per responsible OSINT specification.',
      },
      checkedAt: new Date().toISOString(),
    };
  }
}
