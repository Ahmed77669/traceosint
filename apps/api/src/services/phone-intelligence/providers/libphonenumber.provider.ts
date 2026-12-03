import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { PhoneProvider, ProviderValidationResult } from '../types.js';

/**
 * Tier A: Phone Validation Provider (libphonenumber-js)
 * Validates international E.164 phone format, detects country code, and formats numbers.
 * NOTE: This is strictly validation/parsing — it does NOT provide carrier or identity data.
 */
export class LibPhoneNumberProvider implements PhoneProvider {
  readonly id = 'libphonenumber';
  readonly name = 'Google libphonenumber';
  readonly tier = 'A_VALIDATION' as const;
  readonly description = 'International E.164 standard phone validation and country code parsing';

  isConfigured(): boolean {
    return true; // Always available built-in
  }

  async lookup(e164: string): Promise<{ validation?: ProviderValidationResult; error?: string }> {
    const parsed = parsePhoneNumberFromString(e164);
    if (!parsed || !parsed.isValid()) {
      return { error: 'Invalid international phone number format' };
    }

    return {
      validation: {
        isValid: true,
        e164: parsed.format('E.164'),
        internationalFormat: parsed.formatInternational(),
        nationalFormat: parsed.formatNational(),
        countryCode: parsed.country || 'UNKNOWN',
        countryCallingCode: '+' + parsed.countryCallingCode,
        provider: 'Google libphonenumber (Standard Validation)',
      },
    };
  }
}
