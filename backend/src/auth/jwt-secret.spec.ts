import { MIN_JWT_SECRET_LENGTH, requireJwtSecret } from './jwt-secret';

describe('requireJwtSecret (S-5)', () => {
  it('thiếu khoá thì dừng ở mọi môi trường', () => {
    expect(() => requireJwtSecret(undefined, 'development')).toThrow(/chưa được cấu hình/);
    expect(() => requireJwtSecret('', 'production')).toThrow(/chưa được cấu hình/);
  });
  it('khoá ngắn chỉ bị chặn khi chạy thật', () => {
    expect(requireJwtSecret('ngan', 'development')).toBe('ngan');
    expect(() => requireJwtSecret('ngan', 'production')).toThrow(/quá ngắn/);
    const ok = 'x'.repeat(MIN_JWT_SECRET_LENGTH);
    expect(requireJwtSecret(ok, 'production')).toBe(ok);
  });
});
