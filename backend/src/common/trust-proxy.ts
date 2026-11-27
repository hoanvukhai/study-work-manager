/**
 * TRUST_PROXY → tham số «trust proxy» của Express (QD-93, S-3).
 * Chạy sau Caddy/Nginx mà không đặt thì mọi yêu cầu mang IP của proxy: giới hạn tần suất (đăng nhập 10 lần/phút…)
 * thành dùng chung cho TẤT CẢ người dùng. Nên đặt số bước proxy (thường là 1); «true» tin mọi X-Forwarded-For nên
 * người dùng tự đổi được IP để lách giới hạn.
 * Trống = không tin proxy nào (chạy trực tiếp, máy phát triển).
 */
export function parseTrustProxy(raw: string | undefined): boolean | number | string | undefined {
  const v = raw?.trim();
  if (!v) return undefined;
  if (v === 'false') return false;
  if (v === 'true') return true;
  if (/^\d+$/.test(v)) return Number(v);
  // Danh sách IP hoặc dải mạng, ví dụ "loopback, 172.16.0.0/12"
  return v;
}
