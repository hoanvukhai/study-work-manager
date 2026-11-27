import { createHash, randomBytes } from 'crypto';
import { base32Encode } from './totp';

/** Số mã khôi phục cấp khi bật xác thực hai lớp (QD-97). */
export const RECOVERY_CODE_COUNT = 10;

/** Mỗi mã 10 ký tự base32 (50 bit) dạng «abcde-fghij», dùng khi mất điện thoại; mỗi mã dùng một lần. */
export function generateRecoveryCodes(count = RECOVERY_CODE_COUNT): string[] {
  return Array.from({ length: count }, () => {
    const s = base32Encode(randomBytes(7)).slice(0, 10).toLowerCase();
    return `${s.slice(0, 5)}-${s.slice(5)}`;
  });
}

/** Bỏ khoảng trắng, gạch nối, chữ hoa trước khi so: «ABCDE FGHIJ» = «abcde-fghij». */
export function normalizeRecoveryCode(code: string): string {
  return code.toLowerCase().replace(/[\s-]/g, '');
}

/** CSDL chỉ lưu băm SHA-256 (mã đủ ngẫu nhiên nên không cần bcrypt). */
export function hashRecoveryCode(code: string): string {
  return createHash('sha256').update(normalizeRecoveryCode(code)).digest('hex');
}

export function looksLikeRecoveryCode(code: string): boolean {
  return /^[a-z2-7]{10}$/.test(normalizeRecoveryCode(code));
}
