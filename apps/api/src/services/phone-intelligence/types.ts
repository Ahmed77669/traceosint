import type { ConfidenceLevel } from '@traceosint/types';

export type PhoneTier = 'A_VALIDATION' | 'B_CARRIER' | 'C_IDENTITY' | 'D_SOCIAL';

export interface ProviderValidationResult {
  isValid: boolean;
  e164: string;
  internationalFormat: string;
  nationalFormat: string;
  countryCode: string;
  countryCallingCode: string;
  provider: string;
}

export interface ProviderCarrierResult {
  carrierName?: string;
  lineType?: 'mobile' | 'landline' | 'voip' | 'toll_free' | 'unknown';
  countryName?: string;
  networkCode?: string;
  isPorted?: boolean;
  provider: string;
}

export interface ProviderIdentityResult {
  callerName?: string;
  callerType?: 'consumer' | 'business' | 'unknown';
  registeredEntity?: string;
  provider: string;
}

export interface ProviderSocialAssociation {
  platform: 'facebook' | 'telegram' | 'whatsapp' | 'instagram' | 'linkedin' | 'github' | 'twitter' | 'other';
  platformName: string;
  profileUrl: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  confidence: ConfidenceLevel;
  confidenceSignals: string[];
  sourceProvider: string;
  disclaimer: string;
}

export interface AggregatedPhoneIntelligence {
  phone: string;
  validation: ProviderValidationResult;
  carrier?: ProviderCarrierResult;
  identity?: ProviderIdentityResult;
  socialAssociations: ProviderSocialAssociation[];
  unsupportedPlatforms: Array<{
    platform: string;
    reason: string;
    requiredProvider: string;
  }>;
}

export interface PhoneProvider {
  readonly id: string;
  readonly name: string;
  readonly tier: PhoneTier;
  readonly description: string;
  isConfigured(): boolean;
  lookup(e164: string): Promise<{
    validation?: ProviderValidationResult;
    carrier?: ProviderCarrierResult;
    identity?: ProviderIdentityResult;
    socialAssociations?: ProviderSocialAssociation[];
    error?: string;
  }>;
}
