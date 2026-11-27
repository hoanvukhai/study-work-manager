import { isSafeHttpUrl } from './safe-url';

export const MAX_NOTE_SOURCES = 10;

/**
 * Đọc danh sách nguồn tham khảo của một Ghi chú (tối đa 10 URL an toàn http/https, không trùng lặp).
 * Tự động gộp `url` chính và mảng `metadata.sources` để tương thích ngược 100% với dữ liệu cũ.
 */
export function readNoteSources(url?: string | null, metadata?: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  const pushOne = (raw: unknown) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 2048 || !isSafeHttpUrl(trimmed)) return;
    if (seen.has(trimmed)) return;
    seen.add(trimmed);
    if (out.length < MAX_NOTE_SOURCES) out.push(trimmed);
  };

  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const rawSources = (metadata as Record<string, unknown>).sources;
    if (Array.isArray(rawSources)) {
      for (const s of rawSources) pushOne(s);
    }
  }
  if (url) {
    const trimmed = url.trim();
    if (trimmed && isSafeHttpUrl(trimmed) && !seen.has(trimmed)) {
      out.unshift(trimmed);
      if (out.length > MAX_NOTE_SOURCES) out.length = MAX_NOTE_SOURCES;
    }
  }
  return out;
}
