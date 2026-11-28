/** Độ dài tối đa của một liên kết người dùng nhập (nguồn của ghi chú, liên kết của mục). */
export const MAX_URL_LENGTH = 2048;

/**
 * Liên kết người dùng nhập chỉ được là http:// hoặc https:// (QD-93, S-1).
 * Liên kết được hiện thành `<a href>` (cả trên trang chia sẻ công khai), nên `javascript:`, `data:`, `vbscript:`…
 * phải bị chặn ngay khi lưu: `new URL()` coi các chuỗi đó là hợp lệ nên không đủ để kiểm tra.
 */
export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || raw.length > MAX_URL_LENGTH) return false;
  try {
    const u = new URL(raw);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.length > 0;
  } catch {
    return false;
  }
}
