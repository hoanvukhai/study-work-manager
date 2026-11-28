import { createHmac, randomBytes } from 'crypto';

/**
 * Mã dùng một lần theo thời gian (TOTP, RFC 6238; HOTP, RFC 4226) cho xác thực hai lớp (QD-97).
 * Tự viết bằng `crypto` của Node (HMAC-SHA1, 6 số, 30 giây): khớp Google Authenticator, Microsoft Authenticator…
 * mà không thêm thư viện.
 */
export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(str: string): Buffer {
  const clean = str.toUpperCase().replace(/[\s=-]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) throw new Error('Khoá base32 không hợp lệ');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** Khoá bí mật mới: 20 byte ngẫu nhiên (160 bit, RFC 4226 khuyên), dạng base32 để nhập vào ứng dụng xác thực. */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

/** Bước thời gian (mỗi 30 giây một bước). */
export function totpStep(nowMs = Date.now()): number {
  return Math.floor(nowMs / 1000 / TOTP_PERIOD_SECONDS);
}

/** Mã HOTP 6 số của một bước. */
export function hotp(secretBase32: string, counter: number): string {
  const key = base32Decode(secretBase32);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = createHmac('sha1', key).update(msg).digest();
  const offset = h[h.length - 1] & 0x0f;
  const bin = ((h[offset] & 0x7f) << 24) | (h[offset + 1] << 16) | (h[offset + 2] << 8) | h[offset + 3];
  return String(bin % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0');
}

/**
 * Kiểm mã người dùng gõ: chấp nhận lệch ±1 bước (đồng hồ điện thoại lệch tới 30 giây) và từ chối mã của bước
 * đã dùng rồi (`lastStep`) để mã bị nhìn trộm không dùng lại được. Trả bước khớp, hoặc null.
 */
export function verifyTotp(secretBase32: string, code: string, opts: { nowMs?: number; lastStep?: number | null; window?: number } = {}): number | null {
  const digits = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(digits)) return null;
  const now = totpStep(opts.nowMs);
  const win = opts.window ?? 1;
  for (let s = now - win; s <= now + win; s++) {
    if (opts.lastStep != null && s <= opts.lastStep) continue;
    if (hotp(secretBase32, s) === digits) return s;
  }
  return null;
}

/** Đường dẫn otpauth:// cho mã QR (ứng dụng xác thực đọc được). */
export function otpauthUri(secretBase32: string, account: string, issuer: string): string {
  const label = encodeURIComponent(`${issuer}:${account}`);
  const params = new URLSearchParams({ secret: secretBase32, issuer, algorithm: 'SHA1', digits: String(TOTP_DIGITS), period: String(TOTP_PERIOD_SECONDS) });
  return `otpauth://totp/${label}?${params.toString()}`;
}
