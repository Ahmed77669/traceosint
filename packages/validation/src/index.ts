import { z } from 'zod';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

// ============================================================
// Constants
// ============================================================

const USERNAME_MIN_LENGTH = 1;
const USERNAME_MAX_LENGTH = 64;
const USERNAME_PATTERN = /^[a-zA-Z0-9._\-]+$/;

// ============================================================
// Schemas
// ============================================================

/** Validates a social-media style username */
export const usernameSchema = z
  .string()
  .trim()
  .min(USERNAME_MIN_LENGTH, 'Username must be at least 1 character')
  .max(USERNAME_MAX_LENGTH, `Username must be at most ${USERNAME_MAX_LENGTH} characters`)
  .regex(
    USERNAME_PATTERN,
    'Username may only contain letters, numbers, dots, dashes, and underscores',
  );

/** Validates and normalises an email address */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Invalid email address')
  .max(254, 'Email address too long');

/** Validates and normalises a phone number to E.164 format */
export const phoneSchema = z
  .string()
  .trim()
  .transform((val) => {
    const parsed = parsePhoneNumberFromString(val);
    if (parsed && parsed.isValid()) {
      return parsed.format('E.164');
    }
    return val;
  })
  .refine((val) => {
    const parsed = parsePhoneNumberFromString(val);
    return parsed !== undefined && parsed.isValid();
  }, 'Invalid phone number. Use international format e.g. +201012345678');

/** Discriminated union for search creation — enforces type-specific query rules */
export const createSearchSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('username'),
    query: usernameSchema,
    enableRecursive: z.boolean().optional().default(false),
  }),
  z.object({
    type: z.literal('email'),
    query: emailSchema,
    enableRecursive: z.boolean().optional().default(false),
  }),
  z.object({
    type: z.literal('phone'),
    query: phoneSchema,
    enableRecursive: z.boolean().optional().default(false),
  }),
]);

/** User registration schema */
export const registerSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  name: z.string().trim().min(1).max(100).optional(),
});

/** User login schema */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

/** Save a search result for a user */
export const savedResultSchema = z.object({
  searchResultId: z.string().uuid(),
  notes: z.string().max(1000).optional(),
});

/** Export request schema */
export const exportSchema = z.object({
  format: z.enum(['csv', 'json']),
  searchId: z.string().uuid(),
});

// ============================================================
// Normalisation utilities
// ============================================================

/**
 * Strip whitespace from a username.
 */
export function normalizeUsername(input: string): string {
  return input.trim().replace(/\s+/g, '');
}

/**
 * Lowercase + trim an email address.
 */
export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

/**
 * Parse and normalise a phone number to E.164.
 * Returns null when the input is not a valid phone number.
 */
export function normalizePhone(input: string): string | null {
  const parsed = parsePhoneNumberFromString(input.trim());
  if (parsed && parsed.isValid()) {
    return parsed.format('E.164');
  }
  return null;
}

/**
 * Produce a privacy-preserving masked version of a query for display.
 *
 * @example
 *   maskQuery('john_doe', 'username')  => 'j***e'
 *   maskQuery('john@example.com', 'email') => 'j***n@example.com'
 *   maskQuery('+201012345678', 'phone') => '+20***78'
 */
export function maskQuery(query: string, type: 'username' | 'email' | 'phone'): string {
  if (type === 'email') {
    const atIndex = query.indexOf('@');
    if (atIndex === -1) return '***@***';
    const local = query.slice(0, atIndex);
    const domain = query.slice(atIndex + 1);
    const maskedLocal =
      local.length <= 2
        ? (local[0] ?? '') + '***'
        : (local[0] ?? '') + '***' + (local[local.length - 1] ?? '');
    return `${maskedLocal}@${domain}`;
  }

  if (type === 'phone') {
    // Show country code prefix (up to +XX) and last 2 digits only
    return query.slice(0, 3) + '***' + query.slice(-2);
  }

  // Username: show first and last char
  if (query.length <= 2) return (query[0] ?? '') + '***';
  return (query[0] ?? '') + '***' + (query[query.length - 1] ?? '');
}

/**
 * Produce a simple non-cryptographic hash of a query string for
 * cache key / deduplication purposes.
 *
 * NOTE: For security-sensitive hashing use crypto.createHash('sha256').
 */
export function hashQuery(query: string): string {
  let hash = 0;
  for (let i = 0; i < query.length; i++) {
    const char = query.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// ============================================================
// Inferred types
// ============================================================

export type CreateSearchInput = z.infer<typeof createSearchSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SavedResultInput = z.infer<typeof savedResultSchema>;
export type ExportInput = z.infer<typeof exportSchema>;
