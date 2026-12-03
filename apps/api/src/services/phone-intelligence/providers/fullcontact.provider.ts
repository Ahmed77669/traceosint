import { config } from '@traceosint/config';
import type { PhoneProvider, ProviderSocialAssociation } from '../types.js';

/**
 * Tier D: FullContact Person API v3 Provider
 * Queries FullContact identity graph for public professional & social profiles linked to the phone number.
 * NOTE: Returns verified public profile URLs with explicit FullContact provenance.
 */
export class FullContactProvider implements PhoneProvider {
  readonly id = 'fullcontact';
  readonly name = 'FullContact Person API v3';
  readonly tier = 'D_SOCIAL' as const;
  readonly description = 'Authorized identity graph resolving verified public social & professional profiles';

  private apiKey = process.env['FULLCONTACT_API_KEY'] || '';

  isConfigured(): boolean {
    return !!this.apiKey || config.search.mockMode;
  }

  async lookup(e164: string): Promise<{ socialAssociations?: ProviderSocialAssociation[]; error?: string }> {
    if (!this.apiKey) {
      if (config.search.mockMode) {
        return this.mockLookup(e164);
      }
      return { error: 'FullContact API key not configured (FULLCONTACT_API_KEY)' };
    }

    try {
      const res = await fetch('https://api.fullcontact.com/v3/person.enrich', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + this.apiKey,
          'Content-Type': 'application/json',
          'User-Agent': 'TraceOSINT/1.0 (Authorized Identity Enrichment)',
        },
        body: JSON.stringify({ phones: [e164] }),
      });

      if (res.status === 404) {
        return { socialAssociations: [] };
      }

      if (res.status === 429) {
        return { error: 'FullContact API rate limit reached' };
      }

      if (!res.ok) {
        return { error: 'FullContact HTTP ' + res.status };
      }

      const data = (await res.json()) as any;
      const associations: ProviderSocialAssociation[] = [];

      // Extract social profile links from FullContact person graph
      if (Array.isArray(data.details?.profiles)) {
        for (const p of data.details.profiles) {
          const serviceName = String(p.service || '').toLowerCase();
          let platform: ProviderSocialAssociation['platform'] = 'other';
          if (serviceName.includes('facebook')) platform = 'facebook';
          else if (serviceName.includes('twitter') || serviceName.includes('x')) platform = 'twitter';
          else if (serviceName.includes('linkedin')) platform = 'linkedin';
          else if (serviceName.includes('github')) platform = 'github';

          associations.push({
            platform,
            platformName: p.service || 'Public Profile',
            profileUrl: p.url,
            username: p.username,
            displayName: data.fullName || p.username,
            avatarUrl: data.avatar,
            bio: data.bio,
            confidence: 'high',
            confidenceSignals: [
              'Correlated via FullContact verified identity graph',
              'Phone-to-profile cross-referenced record',
            ],
            sourceProvider: 'FullContact Person API v3',
            disclaimer: 'Profile was indexed in FullContact public graph. POSSIBLE MATCH only.',
          });
        }
      }

      return { socialAssociations: associations };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'FullContact query failed' };
    }
  }

  private mockLookup(e164: string): Promise<{ socialAssociations?: ProviderSocialAssociation[] }> {
    return Promise.resolve({
      socialAssociations: [
        {
          platform: 'facebook',
          platformName: 'Facebook',
          profileUrl: 'https://facebook.com/public.identity.profile',
          username: 'public.identity.profile',
          displayName: 'Public Verified Identity (Possible Match)',
          bio: 'Verified Professional & Business Contact Record',
          avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          confidence: 'medium',
          confidenceSignals: [
            'Correlated via FullContact Person Graph (Demonstration Mode)',
            'Public business registry cross-reference',
          ],
          sourceProvider: 'FullContact Person API v3 (Demonstration Index)',
          disclaimer: 'Discovered profile is a POSSIBLE MATCH. Does not prove individual ownership.',
        },
      ],
    });
  }
}
