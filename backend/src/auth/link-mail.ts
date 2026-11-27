/** Mỗi tài khoản, mỗi loại thư có liên kết: hai thư cách nhau ít nhất ngần này giây (QD-93 S-7, QD-94). */
export const RESET_COOLDOWN_SECONDS = 60;
/** … và tối đa ngần này thư trong 24 giờ. */
export const RESET_MAX_PER_DAY = 5;

/**
 * Được gửi thêm một thư có liên kết (đặt lại mật khẩu, xác thực email) không: `recent` là các lần gửi trong 24 giờ qua,
 * mới nhất trước. Chống dùng app để làm phiền hộp thư người khác.
 */
export function linkMailAllowed(recent: { createdAt: Date }[], now = Date.now()): boolean {
  if (recent.length >= RESET_MAX_PER_DAY) return false;
  return !(recent[0] && now - recent[0].createdAt.getTime() < RESET_COOLDOWN_SECONDS * 1000);
}
