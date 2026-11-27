import { parseTrustProxy } from './trust-proxy';

describe('parseTrustProxy (S-3)', () => {
  it('trống thì không tin proxy nào', () => {
    expect(parseTrustProxy(undefined)).toBeUndefined();
    expect(parseTrustProxy('  ')).toBeUndefined();
  });
  it('số bước proxy, true/false, danh sách dải mạng', () => {
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('true')).toBe(true);
    expect(parseTrustProxy('loopback, 172.16.0.0/12')).toBe('loopback, 172.16.0.0/12');
  });
});
