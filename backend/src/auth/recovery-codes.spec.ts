import { generateRecoveryCodes, hashRecoveryCode, looksLikeRecoveryCode, normalizeRecoveryCode, RECOVERY_CODE_COUNT } from './recovery-codes';

describe('mã khôi phục (QD-97)', () => {
  it('đủ số mã, định dạng abcde-fghij, không trùng', () => {
    const codes = generateRecoveryCodes();
    expect(codes).toHaveLength(RECOVERY_CODE_COUNT);
    for (const c of codes) expect(c).toMatch(/^[a-z2-7]{5}-[a-z2-7]{5}$/);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('gõ hoa, có dấu cách hay thiếu gạch nối vẫn khớp cùng một băm', () => {
    expect(normalizeRecoveryCode(' ABCDE fghij ')).toBe('abcdefghij');
    expect(hashRecoveryCode('abcde-fghij')).toBe(hashRecoveryCode('ABCDE FGHIJ'));
    expect(looksLikeRecoveryCode('abcde-fghij')).toBe(true);
    expect(looksLikeRecoveryCode('123456')).toBe(false);
  });
});
