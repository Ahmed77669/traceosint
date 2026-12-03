import { URL } from 'url';

// Allowed external domains for platform checks
const ALLOWED_API_DOMAINS = new Set([
  'api.github.com',
  'gitlab.com',
  'www.reddit.com',
  'oauth.reddit.com',
  'dev.to',
  'api.dev.to',
  'medium.com',
  'api.stackexchange.com',
  'api.twitch.tv',
  'id.twitch.tv',
  'store.steampowered.com',
  'steamcommunity.com',
  'www.googleapis.com',
  'www.pinterest.com',
  'www.facebook.com',
  'graph.facebook.com',
  'm.facebook.com',
  'www.instagram.com',
  'api.instagram.com',
  'graph.instagram.com',
  'api.gravatar.com',
  'gravatar.com',
]);

// Blocked IP ranges & internal hostnames
const BLOCKED_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
  /^192\.168\./,
  /^::1$/,
  /^localhost$/i,
  /^0\.0\.0\.0/,
  /^169\.254\./,
  /^fc00:/,
  /^fd[0-9a-f][0-9a-f]:/i,
];

export function validateExternalUrl(url: string): { valid: boolean; reason?: string } {
  try {
    const parsed = new URL(url);

    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Only HTTPS connections are allowed' };
    }

    const hostname = parsed.hostname.toLowerCase();

    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(hostname)) {
        return { valid: false, reason: 'Private or local IP ranges are strictly blocked' };
      }
    }

    if (!ALLOWED_API_DOMAINS.has(hostname)) {
      return { valid: false, reason: `Domain ${hostname} is not in the authorized platform allowlist` };
    }

    return { valid: true };
  } catch {
    return { valid: false, reason: 'Malformed URL provided' };
  }
}
