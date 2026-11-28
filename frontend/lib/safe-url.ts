/**
 * Liên kết do người dùng nhập chỉ được gắn vào `href` khi là http:// hoặc https:// (QD-93, S-1).
 * React 18 không chặn `javascript:` trong href, nên liên kết cũ hoặc dữ liệu gửi thẳng qua API
 * (`javascript:`, `data:`…) trả `undefined`: thẻ <a> vẫn hiện chữ nhưng không bấm ra được.
 */
export function safeHref(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : undefined;
  } catch {
    return undefined;
  }
}
