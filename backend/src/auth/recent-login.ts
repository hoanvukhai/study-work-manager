/** Thao tác nguy hiểm với tài khoản không có mật khẩu (chỉ Google) đòi vừa đăng nhập trong ngần này giây (QD-95, QD-96). */
export const RECENT_LOGIN_SECONDS = 10 * 60;

/** Token (iat, giây) được cấp trong RECENT_LOGIN_SECONDS giây gần đây. */
export function isRecentLogin(tokenIssuedAt: number | undefined, now = Date.now()): boolean {
  return typeof tokenIssuedAt === 'number' && now / 1000 - tokenIssuedAt <= RECENT_LOGIN_SECONDS;
}
