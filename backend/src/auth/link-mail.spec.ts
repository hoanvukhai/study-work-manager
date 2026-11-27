import { linkMailAllowed, RESET_COOLDOWN_SECONDS, RESET_MAX_PER_DAY } from './link-mail';

describe('linkMailAllowed (QD-93 S-7, QD-94)', () => {
  const now = Date.parse('2026-11-27T10:00:00Z');
  const ago = (sec: number) => ({ createdAt: new Date(now - sec * 1000) });

  it('chưa gửi lần nào thì được', () => {
    expect(linkMailAllowed([], now)).toBe(true);
  });
  it('lần trước chưa đủ khoảng chờ thì không được', () => {
    expect(linkMailAllowed([ago(RESET_COOLDOWN_SECONDS - 1)], now)).toBe(false);
    expect(linkMailAllowed([ago(RESET_COOLDOWN_SECONDS + 1)], now)).toBe(true);
  });
  it('đủ số thư trong 24 giờ thì không được nữa', () => {
    const many = Array.from({ length: RESET_MAX_PER_DAY }, (_, i) => ago(3600 * (i + 1)));
    expect(linkMailAllowed(many, now)).toBe(false);
    expect(linkMailAllowed(many.slice(1), now)).toBe(true);
  });
});
