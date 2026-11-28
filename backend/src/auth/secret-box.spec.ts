import { derivedKey, openSecret, sealSecret } from './secret-box';

describe('secret-box (QD-97)', () => {
  const saved = process.env.JWT_SECRET;
  beforeAll(() => (process.env.JWT_SECRET = 'khoa-thu-cho-test-secret-box-0123456789'));
  afterAll(() => {
    if (saved === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = saved;
  });

  it('mã hoá rồi giải mã ra đúng, mỗi lần mã hoá khác nhau, không chứa bản gốc', () => {
    const a = sealSecret('JBSWY3DPEHPK3PXP');
    const b = sealSecret('JBSWY3DPEHPK3PXP');
    expect(a).not.toBe(b);
    expect(a).not.toContain('JBSWY3DPEHPK3PXP');
    expect(openSecret(a)).toBe('JBSWY3DPEHPK3PXP');
  });

  it('bị sửa hoặc đổi JWT_SECRET thì không giải mã được', () => {
    const sealed = sealSecret('JBSWY3DPEHPK3PXP');
    const parts = sealed.split('.');
    parts[3] = Buffer.from('khac').toString('base64url');
    expect(() => openSecret(parts.join('.'))).toThrow();
    process.env.JWT_SECRET = 'mot-khoa-khac-hoan-toan-0123456789abcdef';
    expect(() => openSecret(sealed)).toThrow();
    process.env.JWT_SECRET = 'khoa-thu-cho-test-secret-box-0123456789';
  });

  it('khoá con theo mục đích khác nhau', () => {
    expect(derivedKey('totp-secret').equals(derivedKey('2fa-ticket'))).toBe(false);
  });
});
