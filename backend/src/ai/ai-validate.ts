// Kiểm tra và làm sạch kết quả AI trước khi trả cho người dùng — HÀM THUẦN (spec/06 B1).
// Nguyên tắc: kết quả của AI luôn chỉ là BẢN NHÁP; mọi thứ phải qua kiểm tra, người dùng duyệt rồi mới lưu.

export interface DraftCard {
  front: string;
  back: string;
}

export const MAX_CARDS = 10;
export const FRONT_MAX = 200;
export const BACK_MAX = 500;

export function clampText(text: string | null | undefined, max: number): string {
  const chars = Array.from((text ?? '').replace(/\r\n?/g, '\n'));
  return chars.length <= max ? chars.join('') : chars.slice(0, max).join('');
}

/** Lấy mảng JSON từ câu trả lời (bỏ rào ```json), hợp lệ hoá từng thẻ; trả null nếu không dùng được. */
export function parseCardsJson(text: string): DraftCard[] | null {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: DraftCard[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { front, back } = item as Record<string, unknown>;
    if (typeof front !== 'string' || typeof back !== 'string') continue;
    const f = front.replace(/\s+/g, ' ').trim();
    const b = back.replace(/\s+/g, ' ').trim();
    // "::" là dấu phân cách của thẻ; có bên trong thì dòng sẽ bị tách sai
    if (!f || !b || f.includes('::') || b.includes('::')) continue;
    if (Array.from(f).length > FRONT_MAX || Array.from(b).length > BACK_MAX) continue;
    const key = f.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ front: f, back: b });
    if (out.length >= MAX_CARDS) break;
  }
  return out.length > 0 ? out : null;
}

export const MAX_STEPS = 8;
export const STEP_MAX = 120;

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/**
 * Bước gợi ý cho một việc (24/11): mảng JSON các chuỗi (nhận cả dạng {title|text|step}).
 * Bỏ đầu dòng kiểu «1.», «-», «[ ]»; bỏ bước rỗng, quá dài, trùng nhau hoặc trùng bước đã có (không phân biệt hoa thường, dấu).
 * Không đọc được mảng → null; đọc được mà không còn bước mới → mảng rỗng.
 */
export function parseStepsJson(text: string, existing: string[] = []): string[] | null {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
  if (!Array.isArray(raw)) return null;
  const seen = new Set(existing.map((s) => fold(s.replace(/\s+/g, ' ').trim())));
  const out: string[] = [];
  for (const item of raw) {
    const v =
      typeof item === 'string'
        ? item
        : item && typeof item === 'object'
          ? ['title', 'text', 'step'].map((k) => (item as Record<string, unknown>)[k]).find((x) => typeof x === 'string')
          : undefined;
    if (typeof v !== 'string') continue;
    const s = v
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(?:[-*+•]|\d+[.)])\s+/, '')
      .replace(/^\[(?: |x|X)\]\s*/, '')
      .trim();
    if (!s || Array.from(s).length > STEP_MAX) continue;
    const key = fold(s);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= MAX_STEPS) break;
  }
  return out;
}
