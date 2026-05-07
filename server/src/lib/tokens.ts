import crypto from 'node:crypto';

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import type { AuthPayload } from '../middleware/require-auth.js';

export function hashRefreshToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function refreshTokensMatch(raw: string, storedHashHex: string): boolean {
  const computed = hashRefreshToken(raw);
  try {
    return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(storedHashHex, 'hex'));
  } catch {
    return false;
  }
}

export function signAccessToken(payload: AuthPayload): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  const mins = Number(process.env.ACCESS_TOKEN_EXPIRES_MIN ?? '60');
  if (!secret) throw new Error('JWT_ACCESS_SECRET missing');
  return jwt.sign(payload, secret, { expiresIn: `${mins}m` });
}

export function generateRefreshToken(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
