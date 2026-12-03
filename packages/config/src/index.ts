/**
 * TraceOSINT Application Configuration
 *
 * All config values are read from environment variables with safe defaults.
 * Import this object wherever config is needed — never read process.env directly.
 */

export const config = {
  env: (process.env['NODE_ENV'] ?? 'development') as 'development' | 'production' | 'test',

  api: {
    port: parseInt(process.env['API_PORT'] ?? '4000', 10),
    url: process.env['API_URL'] ?? 'http://localhost:4000',
    corsOrigin: process.env['CORS_ORIGIN'] ?? 'http://localhost:3000',
  },

  database: {
    url: process.env['DATABASE_URL'] ?? '',
  },

  redis: {
    url: process.env['REDIS_URL'] ?? 'redis://localhost:6379',
  },

  auth: {
    secret: process.env['AUTH_SECRET'] ?? 'changeme-in-production',
    url: process.env['AUTH_URL'] ?? 'http://localhost:3000',
    /** Session max-age in seconds (30 days) */
    sessionMaxAge: 30 * 24 * 60 * 60,
    adminEmail: process.env['ADMIN_EMAIL'] ?? 'admin@example.com',
  },

  search: {
    timeoutMs: parseInt(process.env['SEARCH_TIMEOUT_MS'] ?? '30000', 10),
    maxConcurrent: parseInt(process.env['MAX_CONCURRENT_SEARCHES'] ?? '3', 10),
    /** Maximum depth for recursive identity discovery */
    maxRecursiveDepth: 2,
    /** Maximum number of identifiers collected during recursive search */
    maxRecursiveIdentifiers: 25,
    /** TTL for cached search results in seconds */
    cacheTtlSeconds: 3600,
    /** When true, all platform checks return deterministic mock data */
    mockMode: process.env['MOCK_MODE'] === 'true',
  },

  rateLimit: {
    anonSearchesPerHour: parseInt(process.env['ANON_SEARCHES_PER_HOUR'] ?? '5', 10),
    authSearchesPerDay: parseInt(process.env['AUTH_SEARCHES_PER_DAY'] ?? '50', 10),
    /** Default sliding-window size in milliseconds */
    windowMs: 15 * 60 * 1000,
  },

  platforms: {
    github: {
      token: process.env['GITHUB_TOKEN'] ?? '',
    },
    youtube: {
      apiKey: process.env['YOUTUBE_API_KEY'] ?? '',
    },
    twitch: {
      clientId: process.env['TWITCH_CLIENT_ID'] ?? '',
      clientSecret: process.env['TWITCH_CLIENT_SECRET'] ?? '',
    },
    facebook: {
      appId: process.env['FACEBOOK_APP_ID'] ?? '',
      appSecret: process.env['FACEBOOK_APP_SECRET'] ?? '',
    },
    instagram: {
      accessToken: process.env['INSTAGRAM_ACCESS_TOKEN'] ?? '',
    },
  },

  phoneOsint: {
    /** Authorized third-party OSINT enrichment API URL */
    enrichmentApiUrl: process.env['OSINT_PHONE_API_URL'] ?? '',
    /** Authorized third-party OSINT enrichment API key */
    enrichmentApiKey: process.env['OSINT_PHONE_API_KEY'] ?? '',
    /** Numverify API key for telecom / carrier / line validation */
    numverifyApiKey: process.env['NUMVERIFY_API_KEY'] ?? '',
  },

  worker: {
    /** Per-platform HTTP request timeout in ms */
    timeoutMs: 10_000,
    /** Number of retry attempts on transient errors */
    retries: 2,
    /** Base back-off delay in ms between retries */
    backoffMs: 1_000,
  },
} as const;

export type Config = typeof config;
