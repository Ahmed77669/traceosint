import { describe, it, expect } from 'vitest';
import { platformRegistry, registerAllPlatforms } from '../apps/api/src/platforms/index';

describe('Platform Registry & Checkers', () => {
  registerAllPlatforms();

  it('registers all platform checkers across all search pipelines', () => {
    const all = platformRegistry.getAll();
    expect(all.length).toBe(19); // 12 username + 3 email + 4 phone
  });

  it('routes phone queries exclusively to phone-capable checkers', () => {
    const phoneCheckers = platformRegistry.getForType('phone');
    expect(phoneCheckers.length).toBe(4);
    const ids = phoneCheckers.map((c) => c.id);
    expect(ids).toContain('phone_intelligence');
    expect(ids).toContain('facebook_phone');
    expect(ids).toContain('whatsapp');
    expect(ids).toContain('telegram');
  });

  it('routes email queries exclusively to email-capable checkers', () => {
    const emailCheckers = platformRegistry.getForType('email');
    expect(emailCheckers.length).toBe(3);
    const ids = emailCheckers.map((c) => c.id);
    expect(ids).toContain('gravatar');
    expect(ids).toContain('haveibeenpwned');
    expect(ids).toContain('github_email');
  });

  it('routes username queries exclusively to username-capable checkers', () => {
    const usernameCheckers = platformRegistry.getForType('username');
    expect(usernameCheckers.length).toBe(12);
    const ids = usernameCheckers.map((c) => c.id);
    expect(ids).toContain('github');
    expect(ids).toContain('facebook');
    expect(ids).toContain('instagram');
    expect(ids).toContain('reddit');
  });

  it('includes Facebook and Instagram in the username suite', () => {
    expect(platformRegistry.getById('facebook')).toBeDefined();
    expect(platformRegistry.getById('instagram')).toBeDefined();
  });

  it('returns valid results for phone checkers in mock mode', async () => {
    const fbPhone = platformRegistry.getById('facebook_phone');
    expect(fbPhone).toBeDefined();

    if (fbPhone) {
      const result = await fbPhone.check('+201012345678');
      expect(result.platformId).toBe('facebook_phone');
      expect(['found', 'not_found', 'error', 'rate_limited', 'not_configured']).toContain(result.status);
    }
  });
});
