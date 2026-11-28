// Kiểm tra và làm sạch kết quả AI trước khi trả cho người dùng — HÀM THUẦN.
// Nguyên tắc: kết quả của AI luôn chỉ là BẢN NHÁP; mọi thứ phải qua kiểm tra, người dùng duyệt rồi mới lưu.

import { isSafeHttpUrl } from '../common/safe-url';
import { MAX_NOTE_SOURCES } from '../common/note-sources';

export interface DraftCard {
  front: string;
  back: string;
}

export type DraftPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface DraftTaskItem {
  title: string;
  priority?: DraftPriority;
  dueDate?: string; // YYYY-MM-DD
}

export interface DraftEventItem {
  title: string;
  startAt: string; // YYYY-MM-DDTHH:mm
  endAt: string;   // YYYY-MM-DDTHH:mm
}

export type AiDraft =
  | { kind: 'tasks'; items: DraftTaskItem[] }
  | { kind: 'events'; items: DraftEventItem[] }
  | { kind: 'steps'; items: string[]; targetTaskId?: string }
  | { kind: 'cards'; items: DraftCard[] }
  | { kind: 'note'; title: string; body: string; sources?: string[] };

export const MAX_CARDS = 15;
export const FRONT_MAX = 200;
export const BACK_MAX = 500;
export const MAX_STEPS = 10;
export const STEP_MAX = 140;
export const MAX_TASKS = 20;
export const MAX_EVENTS = 20;
export const TASK_TITLE_MAX = 200;
export const NOTE_TITLE_MAX = 200;
export const NOTE_BODY_MAX = 12000;

export function clampText(text: string | null | undefined, max: number): string {
  const chars = Array.from((text ?? '').replace(/\r\n?/g, '\n'));
  return chars.length <= max ? chars.join('') : chars.slice(0, max).join('');
}

/** Chống chèn thẻ đóng giả làm vỡ ranh giới dữ liệu người dùng hoặc tệp đính kèm trong prompt. */
export function sanitizeForPrompt(text: string | null | undefined, max: number): string {
  return clampText(text, max)
    .replace(/<\/?du_lieu_nguoi_dung[^>]*>/gi, '[thẻ đã lọc]')
    .replace(/<\/?huong_dan_he_thong[^>]*>/gi, '[thẻ đã lọc]')
    .replace(/<\/?tep_dinh_kem[^>]*>/gi, '[thẻ đã lọc]')
    .replace(/<\/?ban_nhap_hien_tai[^>]*>/gi, '[thẻ đã lọc]');
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

function normalizeCards(raw: unknown): DraftCard[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: DraftCard[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const { front, back } = item as Record<string, unknown>;
    if (typeof front !== 'string' || typeof back !== 'string') continue;
    const f = front.replace(/\s+/g, ' ').trim();
    const b = back.replace(/\s+/g, ' ').trim();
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
  return normalizeCards(raw);
}

function normalizeSteps(raw: unknown, existing: string[] = []): string[] | null {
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

/**
 * Bước gợi ý cho một việc: mảng JSON các chuỗi (nhận cả dạng {title|text|step}).
 * Bỏ đầu dòng kiểu «1.», «-», «[ ]»; bỏ bước rỗng, quá dài, trùng nhau hoặc trùng bước đã có.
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
  return normalizeSteps(raw, existing);
}

const VALID_PRIORITIES = new Set<DraftPriority>(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_DT_RE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::\d{2})?/;

function parseLocalDateTime(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(LOCAL_DT_RE);
  if (!m) return null;
  const normalized = `${m[1]}T${m[2]}`;
  if (normalized.startsWith('0000-')) return null;
  const d = new Date(`${normalized}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : normalized;
}

function addMinutesLocal(localDt: string, mins: number): string {
  const d = new Date(`${localDt}:00+07:00`);
  const next = new Date(d.getTime() + mins * 60_000);
  // Format lại theo múi giờ VN (+07:00)
  const vn = new Date(next.getTime() + 7 * 3600 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${vn.getUTCFullYear()}-${pad(vn.getUTCMonth() + 1)}-${pad(vn.getUTCDate())}T${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

function normalizeEvents(raw: unknown): DraftEventItem[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: DraftEventItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.title !== 'string') continue;
    const title = r.title.replace(/\s+/g, ' ').trim();
    if (!title || Array.from(title).length > TASK_TITLE_MAX) continue;
    const startAt = parseLocalDateTime(r.startAt);
    if (!startAt) continue;
    let endAt = parseLocalDateTime(r.endAt);
    if (!endAt || new Date(`${endAt}:00+07:00`).getTime() <= new Date(`${startAt}:00+07:00`).getTime()) {
      endAt = addMinutesLocal(startAt, 60);
    }
    const key = `${fold(title)}@${startAt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ title, startAt, endAt });
    if (out.length >= MAX_EVENTS) break;
  }
  return out.length > 0 ? out : null;
}

function normalizeTasks(raw: unknown): DraftTaskItem[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: DraftTaskItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.title !== 'string') continue;
    const title = r.title.replace(/\s+/g, ' ').trim();
    if (!title || Array.from(title).length > TASK_TITLE_MAX) continue;
    const key = fold(title);
    if (seen.has(key)) continue;
    seen.add(key);
    const pr = typeof r.priority === 'string' && VALID_PRIORITIES.has(r.priority.toUpperCase() as DraftPriority) ? (r.priority.toUpperCase() as DraftPriority) : undefined;
    const rawDue = typeof r.dueDate === 'string' ? r.dueDate.trim() : '';
    const due = ISO_DATE_RE.test(rawDue) && !rawDue.startsWith('0000-') ? rawDue : undefined;
    out.push({ title, ...(pr ? { priority: pr } : {}), ...(due ? { dueDate: due } : {}) });
    if (out.length >= MAX_TASKS) break;
  }
  return out.length > 0 ? out : null;
}

const DRAFT_FENCE_RE = /```orbit-draft\s*([\s\S]*?)```/i;

/**
 * Tách khối bản nháp ```orbit-draft ... ``` ở cuối câu trả lời AI (nếu có) và kiểm định chặt.
 * Luôn trả `cleanText` đã gỡ khối kỹ thuật để hiển thị đẹp cho người dùng.
 */
export function extractDraftBlock(fullText: string, activeTaskId?: string): { cleanText: string; draft: AiDraft | null } {
  const m = fullText.match(DRAFT_FENCE_RE);
  if (!m) {
    // Trường hợp stream bị ngắt giữa khối ```orbit-draft chưa đóng: ẩn phần đuôi hỏng đi cho sạch
    const dangling = fullText.search(/```orbit-draft\b/i);
    if (dangling >= 0) return { cleanText: fullText.slice(0, dangling).trim(), draft: null };
    return { cleanText: fullText.trim(), draft: null };
  }

  const cleanText = fullText.replace(DRAFT_FENCE_RE, '').trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(m[1].trim());
  } catch {
    return { cleanText, draft: null };
  }
  if (!parsed || typeof parsed !== 'object') return { cleanText, draft: null };

  const obj = parsed as Record<string, unknown>;
  const kind = typeof obj.kind === 'string' ? obj.kind.toLowerCase().trim() : '';

  if (kind === 'tasks') {
    const items = normalizeTasks(obj.items);
    return { cleanText, draft: items ? { kind: 'tasks', items } : null };
  }
  if (kind === 'events') {
    const items = normalizeEvents(obj.items);
    return { cleanText, draft: items ? { kind: 'events', items } : null };
  }
  if (kind === 'steps') {
    const items = normalizeSteps(obj.items);
    if (!items || items.length === 0) return { cleanText, draft: null };
    const targetTaskId = typeof obj.targetTaskId === 'string' && obj.targetTaskId.trim() ? obj.targetTaskId.trim() : activeTaskId;
    return { cleanText, draft: { kind: 'steps', items, ...(targetTaskId ? { targetTaskId } : {}) } };
  }
  if (kind === 'cards') {
    const items = normalizeCards(obj.items);
    return { cleanText, draft: items ? { kind: 'cards', items } : null };
  }
  if (kind === 'note') {
    const title = typeof obj.title === 'string' ? clampText(obj.title.replace(/\s+/g, ' ').trim(), NOTE_TITLE_MAX) : '';
    const body = typeof obj.body === 'string' ? clampText(obj.body.trim(), NOTE_BODY_MAX) : '';
    if (!title || !body) return { cleanText, draft: null };
    const rawSources: unknown[] = Array.isArray(obj.sources)
      ? obj.sources
      : typeof obj.url === 'string'
        ? [obj.url]
        : typeof obj.source === 'string'
          ? [obj.source]
          : [];
    const seen = new Set<string>();
    const sources: string[] = [];
    for (const s of rawSources) {
      if (typeof s !== 'string') continue;
      const trimmed = s.trim();
      if (!trimmed || !isSafeHttpUrl(trimmed) || seen.has(trimmed)) continue;
      seen.add(trimmed);
      sources.push(trimmed);
      if (sources.length >= MAX_NOTE_SOURCES) break;
    }
    return { cleanText, draft: { kind: 'note', title, body, ...(sources.length > 0 ? { sources } : {}) } };
  }

  return { cleanText, draft: null };
}
