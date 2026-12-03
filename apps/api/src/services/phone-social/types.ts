import type { ConfidenceLevel } from '@traceosint/types';

export type PhoneSocialLookupStatus =
  | 'FOUND'
  | 'NOT_FOUND'
  | 'NOT_SUPPORTED'
  | 'NOT_CONFIGURED'
  | 'RATE_LIMITED'
  | 'ERROR';

export interface PhoneSocialLookupResult {
  platform: 'facebook' | 'telegram' | 'whatsapp' | 'instagram' | 'linkedin' | 'github' | 'twitter' | 'other';
  status: PhoneSocialLookupStatus;
  profileUrl?: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  confidence?: number;
  confidenceLevel?: ConfidenceLevel;
  provider: string;
  evidence: string;
  rawDetails?: Record<string, unknown>;
  error?: string;
}

export interface PhoneSocialProvider {
  readonly id: string;
  readonly name: string;
  readonly supportedPlatforms: ReadonlyArray<'facebook' | 'telegram' | 'whatsapp' | 'instagram' | 'linkedin' | 'github' | 'twitter'>;
  isConfigured(): boolean;
  lookupByPhone(e164Phone: string, targetPlatform?: string): Promise<PhoneSocialLookupResult>;
}
