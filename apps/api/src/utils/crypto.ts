import { createHash } from 'crypto';
import bcrypt from 'bcryptjs';

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashQuery(query: string): string {
  return createHash('sha256').update(query.toLowerCase().trim()).digest('hex').slice(0, 16);
}

export function maskQuery(query: string, type: 'username' | 'email' | 'phone'): string {
  if (type === 'email') {
    const atIdx = query.indexOf('@');
    if (atIdx <= 0) return '***@***';
    const local = query.slice(0, atIdx);
    const domain = query.slice(atIdx);
    const maskedLocal = local.length <= 2
      ? local[0] + '***'
      : local[0] + '***' + local[local.length - 1];
    return maskedLocal + domain;
  }
  if (type === 'phone') {
    return query.slice(0, 4) + '***' + query.slice(-2);
  }
  if (query.length <= 2) return query[0] + '***';
  return query[0] + '***' + query[query.length - 1];
}
