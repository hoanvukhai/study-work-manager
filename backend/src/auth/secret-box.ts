import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'crypto';
import { requireJwtSecret } from './jwt-secret';

/**
 * Khoá con lấy từ JWT_SECRET bằng HKDF (QD-97): một biến môi trường bí mật dùng cho nhiều mục đích tách biệt,
 * khoá của mục này không suy ra được khoá ký token và ngược lại.
 */
export function derivedKey(purpose: string): Buffer {
  return Buffer.from(hkdfSync('sha256', requireJwtSecret(process.env.JWT_SECRET), 'orbit', purpose, 32));
}

/** Mã hoá AES-256-GCM khoá TOTP trước khi lưu CSDL: lộ bản sao CSDL mà không có JWT_SECRET thì không dùng được. */
export function sealSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', derivedKey('totp-secret'), iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.');
}

export function openSecret(sealed: string): string {
  const [v, iv, tag, ct] = sealed.split('.');
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('Dữ liệu mã hoá không hợp lệ');
  const decipher = createDecipheriv('aes-256-gcm', derivedKey('totp-secret'), Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64url')), decipher.final()]).toString('utf8');
}
