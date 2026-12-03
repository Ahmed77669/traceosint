import { config } from '@traceosint/config';
import { logger } from '../utils/logger.js';

export interface OsintProfileAssociation {
  platform: 'facebook' | 'instagram' | 'linkedin' | 'twitter' | 'github' | 'other';
  profileUrl: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  sourceProvider: string;
  confidence: 'low' | 'medium' | 'high';
  signals: string[];
}

export interface PhoneEnrichmentResult {
  phone: string;
  country?: string;
  carrier?: string;
  lineType?: string;
  callerName?: string;
  associatedProfiles: OsintProfileAssociation[];
  providerUsed?: string;
  error?: string;
}

/**
 * Phone OSINT Intelligence Provider Service
 *
 * Real-world OSINT engines do not query Meta directly because Meta removed
 * reverse phone-to-user lookups in 2018. Instead, OSINT tools query authorized
 * identity enrichment APIs and public telecom/data registries.
 */
export async function queryPhoneOsintProvider(e164Phone: string): Promise<PhoneEnrichmentResult> {
  const result: PhoneEnrichmentResult = {
    phone: e164Phone,
    associatedProfiles: [],
  };

  const { enrichmentApiUrl, enrichmentApiKey, numverifyApiKey } = config.phoneOsint;

  // 1. If an authorized OSINT Enrichment API is configured
  if (enrichmentApiUrl && enrichmentApiKey) {
    try {
      const response = await fetch(enrichmentApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + enrichmentApiKey,
          'User-Agent': 'TraceOSINT/1.0 (Authorized OSINT Engine)',
        },
        body: JSON.stringify({ phone: e164Phone }),
      });

      if (response.ok) {
        const data = (await response.json()) as any;
        result.providerUsed = data.provider || 'Authorized OSINT Provider';
        result.carrier = data.carrier;
        result.lineType = data.line_type;
        result.callerName = data.name || data.caller_name;

        if (Array.isArray(data.profiles)) {
          for (const p of data.profiles) {
            result.associatedProfiles.push({
              platform: p.platform,
              profileUrl: p.url,
              username: p.username,
              displayName: p.name,
              avatarUrl: p.avatar_url,
              bio: p.bio,
              sourceProvider: data.provider || 'OSINT Intelligence Provider',
              confidence: p.confidence || 'medium',
              signals: p.signals || ['Verified phone-to-profile correlation from public index'],
            });
          }
        }
      }
    } catch (err) {
      logger.warn('Phone OSINT provider query failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      result.error = 'Provider query failed';
    }
  }

  // 2. If Numverify API is configured for telecom metadata
  if (numverifyApiKey && !result.carrier) {
    try {
      const cleanDigits = e164Phone.replace(/\D/g, '');
      const numverifyUrl = 'https://apilayer.net/api/validate?access_key=' + numverifyApiKey + '&number=' + cleanDigits;
      const nvRes = await fetch(numverifyUrl);
      if (nvRes.ok) {
        const nvData = (await nvRes.json()) as any;
        if (nvData.valid) {
          result.country = nvData.country_name;
          result.carrier = nvData.carrier;
          result.lineType = nvData.line_type;
        }
      }
    } catch {}
  }

  return result;
}
