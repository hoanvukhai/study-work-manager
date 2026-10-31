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

/** Bản nháp bài học: bỏ rào ```, cắt độ dài, bỏ dòng tiêu đề thừa. */
export function cleanDraft(text: string, max = 1500): string {
  return clampText(text.trim().replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/, '').replace(/^#{1,6}\s.*\n+/, ''), max).trim();
}
