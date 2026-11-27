import { normalizeUrl } from '@/components/capture/AddForms';

export const MAX_NOTE_SOURCES = 10;

/**
 * Đọc danh sách nguồn tham khảo (URL http/https) của một Ghi chú (tối đa 10 link, không trùng lặp).
 * Tự gộp `url` và `metadata.sources` để tương thích ngược với mọi ghi chú cũ.
 */
export function readNoteSources(url?: string | null, metadata?: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  const pushOne = (raw: unknown) => {
    if (typeof raw !== 'string') return;
    const trimmed = raw.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed)) return;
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
    if (trimmed && /^https?:\/\//i.test(trimmed) && !seen.has(trimmed)) {
      out.unshift(trimmed);
      if (out.length > MAX_NOTE_SOURCES) out.length = MAX_NOTE_SOURCES;
    }
  }
  return out;
}

/** Chuẩn hoá danh sách nguồn để gửi lên API `PATCH /objects/:id` (giữ nguyên các thuộc tính metadata khác nếu có). */
export function buildSourcesPatch(
  rawList: string[],
  existingMetadata?: unknown,
): { url: string | null; metadata: Record<string, unknown> } {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const r of rawList) {
    const norm = normalizeUrl(r);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    clean.push(norm);
    if (clean.length >= MAX_NOTE_SOURCES) break;
  }
  const baseMeta =
    existingMetadata && typeof existingMetadata === 'object' && !Array.isArray(existingMetadata)
      ? { ...(existingMetadata as Record<string, unknown>) }
      : {};
  if (clean.length > 0) {
    baseMeta.sources = clean;
  } else {
    delete baseMeta.sources;
  }
  return {
    url: clean[0] ?? null,
    metadata: baseMeta,
  };
}
