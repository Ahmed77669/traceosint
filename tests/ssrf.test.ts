import { describe, it, expect } from 'vitest';
import { validateExternalUrl } from '../apps/api/src/middleware/ssrf.middleware';

describe('SSRF & URL Allowlist Protection', () => {
  it('approves legitimate authorized platform endpoints', () => {
    expect(validateExternalUrl('https://api.github.com/users/octocat').valid).toBe(true);
    expect(validateExternalUrl('https://gitlab.com/api/v4/users').valid).toBe(true);
    expect(validateExternalUrl('https://www.reddit.com/user/test/about.json').valid).toBe(true);
    expect(validateExternalUrl('https://dev.to/api/users/by_username').valid).toBe(true);
    expect(validateExternalUrl('https://www.facebook.com/public_page').valid).toBe(true);
    expect(validateExternalUrl('https://www.instagram.com/public_handle/').valid).toBe(true);
  });

  it('rejects non-HTTPS protocols', () => {
    const result = validateExternalUrl('http://api.github.com/users/octocat');
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('HTTPS');
  });

  it('strictly blocks private and loopback IP ranges', () => {
    expect(validateExternalUrl('https://127.0.0.1/admin').valid).toBe(false);
    expect(validateExternalUrl('https://localhost:4000/api').valid).toBe(false);
    expect(validateExternalUrl('https://192.168.1.1/').valid).toBe(false);
    expect(validateExternalUrl('https://10.0.0.1/internal').valid).toBe(false);
    expect(validateExternalUrl('https://169.254.169.254/latest/meta-data/').valid).toBe(false);
  });

  it('blocks arbitrary unauthorized external domains', () => {
    const result = validateExternalUrl('https://malicious-site.com/exploit');
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('not in the authorized platform allowlist');
  });
});
