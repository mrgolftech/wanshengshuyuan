import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const scryptKey = (pw: string, salt: string, len = 64) =>
  new Promise<Buffer>((res, rej) => scrypt(pw, salt, len, (e, k) => (e ? rej(e) : res(k))));

export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  return `scrypt:${salt}:${(await scryptKey(password, salt)).toString('hex')}`;
}

export async function verifyPasswordAsync(password: string, stored: string): Promise<boolean> {
  const [alg, salt, hex] = stored.split(':');
  if (alg !== 'scrypt' || !salt || !hex) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = await scryptKey(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export const generateSessionToken = () => randomBytes(32).toString('base64url');
export const sha256Hex = (v: string) => createHash('sha256').update(v).digest('hex');
export const generateStrongPassword = (len = 16) => randomBytes(len).toString('base64url').slice(0, len);

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateInviteCode(prefix = 'WS'): string {
  const b = randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i++) out += (i === 4 ? '-' : '') + ALPHABET[b[i] % ALPHABET.length];
  return `${prefix}-${out}`;
}
