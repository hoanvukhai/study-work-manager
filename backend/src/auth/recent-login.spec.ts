import { isRecentLogin, RECENT_LOGIN_SECONDS } from './recent-login';

describe('isRecentLogin (QD-96)', () => {
  const now = Date.parse('2026-11-27T15:00:00Z');
  const iat = (secAgo: number) => Math.floor(now / 1000) - secAgo;
  it('trong 10 phút thì được, quá 10 phút hoặc thiếu iat thì không', () => {
    expect(isRecentLogin(iat(30), now)).toBe(true);
    expect(isRecentLogin(iat(RECENT_LOGIN_SECONDS), now)).toBe(true);
    expect(isRecentLogin(iat(RECENT_LOGIN_SECONDS + 1), now)).toBe(false);
    expect(isRecentLogin(undefined, now)).toBe(false);
  });
});
