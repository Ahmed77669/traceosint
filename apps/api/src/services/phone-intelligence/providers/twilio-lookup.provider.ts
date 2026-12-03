import { parsePhoneNumberFromString } from 'libphonenumber-js';
import type { PhoneProvider, ProviderCarrierResult, ProviderIdentityResult } from '../types.js';

/**
 * Tier B & C: Twilio Lookup v2 Provider
 * Queries Twilio Lookup v2 with Line Type Intelligence (Tier B) and Caller Name CNAM (Tier C).
 * NOTE: CNAM provides registered subscriber/business entity name from telecom records. It is NOT a social account.
 */
export class TwilioLookupProvider implements PhoneProvider {
  readonly id = 'twilio_lookup';
  readonly name = 'Twilio Lookup v2';
  readonly tier = 'B_CARRIER' as const;
  readonly description = 'Telecom line type, carrier identification, and Caller Name (CNAM) enrichment';

  private accountSid = process.env['TWILIO_ACCOUNT_SID'] || '';
  private authToken = process.env['TWILIO_AUTH_TOKEN'] || '';

  isConfigured(): boolean {
    return !!(this.accountSid && this.authToken);
  }

  async lookup(e164: string): Promise<{
    carrier?: ProviderCarrierResult;
    identity?: ProviderIdentityResult;
    error?: string;
  }> {
    if (!this.isConfigured()) {
      return { error: 'Twilio credentials not configured (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)' };
    }

    try {
      const url = 'https://lookups.twilio.com/v2/PhoneNumbers/' + encodeURIComponent(e164) + '?Fields=line_type_intelligence,caller_name';
      const authHeader = 'Basic ' + Buffer.from(this.accountSid + ':' + this.authToken).toString('base64');
      const res = await fetch(url, {
        headers: {
          'Authorization': authHeader,
          'User-Agent': 'TraceOSINT/1.0',
        },
      });

      if (!res.ok) {
        return { error: 'Twilio Lookup HTTP ' + res.status };
      }

      const data = (await res.json()) as any;
      const carrierInfo = data.line_type_intelligence;
      const callerInfo = data.caller_name;

      const carrier: ProviderCarrierResult | undefined = carrierInfo
        ? {
            carrierName: carrierInfo.carrier_name || 'Unknown Carrier',
            lineType: carrierInfo.type || 'unknown',
            networkCode: carrierInfo.mobile_network_code,
            provider: 'Twilio Lookup v2 (Line Type Intelligence)',
          }
        : undefined;

      const identity: ProviderIdentityResult | undefined = callerInfo?.caller_name
        ? {
            callerName: callerInfo.caller_name,
            callerType: callerInfo.caller_type === 'CONSUMER' ? 'consumer' : 'business',
            registeredEntity: callerInfo.caller_name,
            provider: 'Twilio Lookup v2 (Caller Name / CNAM)',
          }
        : undefined;

      return { carrier, identity };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Twilio Lookup query failed' };
    }
  }
}
