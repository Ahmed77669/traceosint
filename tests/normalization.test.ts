import { describe, it, expect } from 'vitest';
import {
  normalizeUsername,
  normalizeEmail,
  normalizePhone,
  maskQuery,
  hashQuery,
  usernameSchema,
  emailSchema,
  phoneSchema,
} from '@traceosint/validation';

describe('Identifier Normalization & Validation', () => {
  describe('Username Normalization', () => {
    it('trims whitespace and removes inner whitespace', () => {
      expect(normalizeUsername('  john_doe  ')).toBe('john_doe');
      expect(normalizeUsername('alice dev')).toBe('alicedev');
    });

    it('validates schema correctly', () => {
      expect(usernameSchema.safeParse('john_doe').success).toBe(true);
      expect(usernameSchema.safeParse('user-name.123').success).toBe(true);
      expect(usernameSchema.safeParse('').success).toBe(false);
      expect(usernameSchema.safeParse('a'.repeat(65)).success).toBe(false);
    });
  });

  describe('Email Normalization', () => {
    it('trims and lowercases domain/email', () => {
      expect(normalizeEmail('  ALICE@Example.COM ')).toBe('alice@example.com');
    });

    it('validates email format', () => {
      expect(emailSchema.safeParse('alex@domain.org').success).toBe(true);
      expect(emailSchema.safeParse('not-an-email').success).toBe(false);
    });
  });

  describe('Phone Normalization', () => {
    it('converts international formats to canonical E.164', () => {
      const normalized = normalizePhone('+201012345678');
      expect(normalized).toBe('+201012345678');
    });

    it('rejects invalid phone numbers', () => {
      expect(normalizePhone('12345')).toBeNull();
      expect(phoneSchema.safeParse('invalid-phone').success).toBe(false);
    });
  });

  describe('Query Masking', () => {
    it('masks usernames appropriately', () => {
      expect(maskQuery('john_doe', 'username')).toBe('j***e');
      expect(maskQuery('ab', 'username')).toBe('a***');
    });

    it('masks email addresses preserving domain', () => {
      expect(maskQuery('alexander@gmail.com', 'email')).toBe('a***r@gmail.com');
      expect(maskQuery('me@test.io', 'email')).toBe('m***@test.io');
    });

    it('masks phone numbers', () => {
      expect(maskQuery('+201012345678', 'phone')).toBe('+20***78');
    });
  });

  describe('Query Hashing', () => {
    it('produces deterministic output', () => {
      expect(hashQuery('john_doe')).toBe(hashQuery('john_doe'));
    });
  });
});
