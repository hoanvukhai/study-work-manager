/**
 * Chỉ nhận địa chỉ đăng ký của các dịch vụ thông báo đẩy đã biết (plan/11 A12), để máy chủ không bị dùng gửi
 * yêu cầu tới địa chỉ tuỳ ý (mạng nội bộ, 169.254.169.254…).
 */
const EXACT_HOSTS = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
const HOST_SUFFIXES = ['.notify.windows.com', '.push.apple.com'];

export function isAllowedPushEndpoint(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  const host = u.hostname.toLowerCase();
  return EXACT_HOSTS.has(host) || HOST_SUFFIXES.some((s) => host.endsWith(s));
}
