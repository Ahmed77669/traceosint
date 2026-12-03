import { config } from '@traceosint/config';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { PhoneProvider, ProviderCarrierResult } from '../types.js';

/**
 * Tier B: Numverify Telecom & Carrier Provider
 * Queries Numverify API to retrieve carrier, telecom network, and line type (mobile/landline).
 * NOTE: Numverify provides telecom metadata ONLY. It does NOT identify individual persons or social media accounts.
 */
export class NumverifyProvider implements PhoneProvider {
  readonly id = 'numverify';
  readonly name = 'Numverify API';
  readonly tier = 'B_CARRIER' as const;
  readonly description = 'Telecom network, carrier name, and line-type (mobile/landline) detection';

  isConfigured(): boolean {
    return !!config.phoneOsint.numverifyApiKey || config.search.mockMode;
  }

  async lookup(e164: string): Promise<{ carrier?: ProviderCarrierResult; error?: string }> {
    const apiKey = config.phoneOsint.numverifyApiKey;

    if (!apiKey) {
      if (config.search.mockMode) {
        return this.mockLookup(e164);
      }
      return { error: 'Numverify API key not configured (NUMVERIFY_API_KEY)' };
    }

    try {
      const cleanDigits = e164.replace(/\D/g, '');
      const url = 'https://apilayer.net/api/validate?access_key=' + apiKey + '&number=' + cleanDigits;
      const res = await fetch(url, { headers: { 'User-Agent': 'TraceOSINT/1.0' } });

      if (!res.ok) {
        return { error: 'Numverify HTTP ' + res.status };
      }

      const data = (await res.json()) as any;
      if (!data.valid) {
        return { error: 'Numverify reported invalid number' };
      }

      let lineType: 'mobile' | 'landline' | 'voip' | 'unknown' = 'unknown';
      if (data.line_type) {
        const lt = String(data.line_type).toLowerCase();
        if (lt.includes('mobile')) lineType = 'mobile';
        else if (lt.includes('landline')) lineType = 'landline';
        else if (lt.includes('voip')) lineType = 'voip';
      }

      return {
        carrier: {
          carrierName: data.carrier || 'Unknown Telecom Carrier',
          lineType,
          countryName: data.country_name,
          provider: 'Numverify Carrier API (Telecom Metadata Only)',
        },
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Numverify query failed' };
    }
  }

  private mockLookup(e164: string): Promise<{ carrier?: ProviderCarrierResult }> {
    const parsed = parsePhoneNumberFromString(e164);
    const country = parsed?.country || 'EG';
    const carrierMap: Record<string, string> = {
      EG: 'Vodafone Egypt / Orange Telecom',
      US: 'Verizon Wireless / AT&T Mobility',
      GB: 'EE / Vodafone UK',
      DE: 'Deutsche Telekom / Vodafone Deutschland',
      SA: 'STC / Mobily',
      AE: 'Etisalat / du',
    };

    return Promise.resolve({
      carrier: {
        carrierName: carrierMap[country] || 'National Mobile Network Operator',
        lineType: 'mobile',
        countryName: parsed?.country || 'International',
        provider: 'Numverify Carrier API (Simulated Telecom Data)',
      },
    });
  }
}
