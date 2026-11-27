import { base32Decode, base32Encode, generateTotpSecret, hotp, otpauthUri, totpStep, verifyTotp } from './totp';

// RFC 6238, phụ lục B (SHA1, khoá ASCII "12345678901234567890"); lấy 6 số cuối của mã 8 số
const RFC_SECRET = base32Encode(Buffer.from('12345678901234567890', 'ascii'));

describe('TOTP (QD-97)', () => {
  it('base32 hai chiều, khoá mới 160 bit', () => {
    expect(RFC_SECRET).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode(RFC_SECRET).toString('ascii')).toBe('12345678901234567890');
    expect(base32Decode(generateTotpSecret())).toHaveLength(20);
  });

  it('khớp bộ số mẫu của RFC 6238', () => {
    const at = (sec: number) => hotp(RFC_SECRET, totpStep(sec * 1000));
    expect(at(59)).toBe('287082');
    expect(at(1111111109)).toBe('081804');
    expect(at(1111111111)).toBe('050471');
    expect(at(1234567890)).toBe('005924');
    expect(at(2000000000)).toBe('279037');
  });

  it('chấp nhận lệch ±1 bước, từ chối mã sai định dạng, mã cũ hơn và mã đã dùng', () => {
    const now = 1_700_000_000_000;
    const step = totpStep(now);
    expect(verifyTotp(RFC_SECRET, hotp(RFC_SECRET, step), { nowMs: now })).toBe(step);
    expect(verifyTotp(RFC_SECRET, hotp(RFC_SECRET, step - 1), { nowMs: now })).toBe(step - 1);
    expect(verifyTotp(RFC_SECRET, hotp(RFC_SECRET, step - 2), { nowMs: now })).toBeNull();
    expect(verifyTotp(RFC_SECRET, '12345', { nowMs: now })).toBeNull();
    expect(verifyTotp(RFC_SECRET, hotp(RFC_SECRET, step), { nowMs: now, lastStep: step })).toBeNull();
  });

  it('otpauth:// cho mã QR', () => {
    const uri = otpauthUri('JBSWY3DPEHPK3PXP', 'an@example.com', 'Orbit');
    expect(uri.startsWith('otpauth://totp/Orbit%3Aan%40example.com?')).toBe(true);
    expect(uri).toContain('secret=JBSWY3DPEHPK3PXP');
    expect(uri).toContain('issuer=Orbit');
  });
});
