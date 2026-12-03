// ============================================================
// TraceOSINT Shared Types
// ============================================================

// Search types
export type SearchType = 'username' | 'email' | 'phone';

export type SearchStatus =
  | 'queued'
  | 'running'
  | 'completed'
  | 'partial'
  | 'failed'
  | 'cancelled';

export type PlatformStatus =
  | 'pending'
  | 'checking'
  | 'found'
  | 'not_found'
  | 'error'
  | 'rate_limited'
  | 'disabled'
  | 'not_configured';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type PlatformCategory =
  | 'social'
  | 'developer'
  | 'gaming'
  | 'video'
  | 'professional'
  | 'other';

export type PlatformHealthStatus = 'healthy' | 'degraded' | 'offline' | 'disabled';

/** Contract every platform checker must implement */
export interface PlatformChecker {
  id: string;
  name: string;
  type: SearchType | SearchType[];
  category: PlatformCategory;
  description: string;
  profileUrlTemplate?: string;
  requiresApiKey: boolean;
  enabled: boolean;
  check(input: string): Promise<PlatformResult>;
}

/** Raw result returned by a single platform checker */
export interface PlatformResult {
  platformId: string;
  platformName: string;
  status: PlatformStatus;
  profileUrl?: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  followers?: number;
  following?: number;
  postsCount?: number;
  joinedAt?: string;
  metadata?: Record<string, unknown>;
  confidence?: ConfidenceLevel;
  confidenceSignals?: string[];
  checkedAt: string;
  durationMs?: number;
  error?: string;
}

/** A search job record */
export interface Search {
  id: string;
  userId?: string;
  queryType: SearchType;
  queryHash: string;
  queryDisplay: string; // masked version e.g. j***_doe
  status: SearchStatus;
  resultCount: number;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  durationMs?: number;
  isAnonymous: boolean;
}

/** Persisted result for one platform within a search */
export interface SearchResult {
  id: string;
  searchId: string;
  platformId: string;
  platformName: string;
  platformCategory: PlatformCategory;
  status: PlatformStatus;
  profileUrl?: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  location?: string;
  followers?: number;
  following?: number;
  confidence?: ConfidenceLevel;
  confidenceSignals?: string[];
  metadata?: Record<string, unknown>;
  checkedAt: string;
  durationMs?: number;
}

/** A result bookmarked by a user */
export interface SavedResult {
  id: string;
  userId: string;
  searchResultId: string;
  platformId: string;
  platformName: string;
  profileUrl: string;
  username?: string;
  displayName?: string;
  notes?: string;
  createdAt: string;
  result?: SearchResult;
}

/** Application user */
export interface User {
  id: string;
  email: string;
  name?: string;
  role: 'user' | 'admin';
  createdAt: string;
  lastLoginAt?: string;
  searchCount: number;
}

/** Current health state of a platform integration */
export interface PlatformHealth {
  platformId: string;
  platformName: string;
  status: PlatformHealthStatus;
  enabled: boolean;
  successRate: number;
  avgLatencyMs: number;
  totalChecks: number;
  lastCheckedAt?: string;
  requiresApiKey: boolean;
  hasApiKey: boolean;
}

/** Admin dashboard statistics */
export interface AdminStats {
  totalUsers: number;
  searchesToday: number;
  searchesThisWeek: number;
  platformHealths: PlatformHealth[];
  avgSearchDurationMs: number;
  rateLimitEvents: number;
}

// ============================================================
// SSE Event types
// ============================================================

export type SSEEventType =
  | 'search_started'
  | 'platform_started'
  | 'platform_result'
  | 'platform_error'
  | 'search_completed'
  | 'search_cancelled'
  | 'search_timeout'
  | 'heartbeat';

export interface SSEEvent {
  type: SSEEventType;
  searchId: string;
  data: unknown;
  timestamp: string;
}

export interface PlatformStartedEvent {
  platformId: string;
  platformName: string;
}

export interface PlatformResultEvent extends PlatformResult {
  searchResultId?: string;
}

export interface SearchCompletedEvent {
  status: SearchStatus;
  resultCount: number;
  durationMs: number;
  partial?: boolean;
}

// ============================================================
// API Request / Response types
// ============================================================

export interface CreateSearchRequest {
  type: SearchType;
  query: string;
  enableRecursive?: boolean;
}

export interface CreateSearchResponse {
  searchId: string;
  status: 'started';
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface ExportOptions {
  format: 'csv' | 'json';
  searchId: string;
}

export interface RecursiveDiscoveryResult {
  depth: number;
  discoveredFrom: string;
  platformId: string;
  identifier: string;
  identifierType: SearchType;
}

// ============================================================
// Phone Intelligence Multi-Tier Types (Tiers A, B, C, D)
// ============================================================

/** Tier A: Phone Validation & Format Parsing */
export interface PhoneValidationTier {
  isValid: boolean;
  e164: string;
  internationalFormat: string;
  nationalFormat: string;
  countryCode: string;
  countryCallingCode: string;
  provider: 'libphonenumber-js';
}

/** Tier B: Telecom & Carrier Intelligence */
export interface PhoneCarrierTier {
  carrierName?: string;
  lineType?: 'mobile' | 'landline' | 'voip' | 'toll_free' | 'unknown';
  countryName?: string;
  networkCode?: string;
  isPorted?: boolean;
  provider: string;
}

/** Tier C: Caller ID & Identity Enrichment */
export interface PhoneIdentityTier {
  callerName?: string;
  callerType?: 'consumer' | 'business' | 'unknown';
  registeredEntity?: string;
  provider: string;
}

/** Tier D: Verified Social-Profile Association */
export interface PhoneSocialProfileTier {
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

/** Comprehensive Multi-Tier Phone Intelligence Report */
export interface PhoneIntelligenceReport {
  phone: string;
  validation: PhoneValidationTier;
  carrier?: PhoneCarrierTier;
  identity?: PhoneIdentityTier;
  socialAssociations: PhoneSocialProfileTier[];
  unsupportedPlatforms: Array<{
    platform: string;
    reason: string;
    requiredProvider: string;
  }>;
}
