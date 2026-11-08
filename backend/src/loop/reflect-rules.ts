// Luật "đáng đúc kết" — HÀM THUẦN, không đụng CSDL (spec/03 L1.2–L1.4).

import { BIG_TASK_MINUTES, FOCUS_MINUTES, MIN_SUBTASKS, REASON_TITLE_MAX, TITLE_MAX } from './constants';

export type ObjType = 'TASK' | 'NOTE' | 'EVENT' | 'REFERENCE';
export type PrefValue = 'AUTO' | 'ALWAYS' | 'NEVER';
export type KindValue = 'APPEND_SOURCE' | 'APPEND_OTHER' | 'NEW_NOTE' | 'SKIPPED';
export type ObjKind = 'LEARNING' | 'CLASS' | 'EXAM' | 'MILESTONE';

export interface ReflectContext {
  type: ObjType;
  title: string;
  pref: PrefValue;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED' | null;
  /** EVENT: đã kết thúc (endAt ≤ now, hoặc startAt + 60' ≤ now nếu không có endAt). */
  ended: boolean;
  estimatedMinutes: number | null;
  childCount: number;
  isChild: boolean;
  recurrenceFreq: 'DAILY' | 'WEEKLY' | 'MONTHLY' | null;
  /** SPAWNED_FROM đi ra, mới nhất trước, đã bỏ Thùng rác. */
  sources: { id: string; type: 'NOTE' | 'REFERENCE'; title: string }[];
  /** NOTE nối bằng RELATES_TO/REFERENCES (hai chiều), updatedAt giảm dần, đã bỏ Thùng rác. */
  linkedNotes: { id: string; title: string }[];
  /** Không gian chứa mục có settings.enableReflect === true. */
  reflectSpaces: { id: string; name: string }[];
  focusMinutes: number;
  /** spec/10: phân loại thêm. Buổi học (CLASS) không tự đáng đúc kết. */
  kind?: ObjKind | null;
  /** LEARN_FOR đi ra: việc mà mục cần học này phục vụ. */
  learnFor?: { id: string; title: string }[];
}

export type ReasonCode = 'ALWAYS' | 'LEARN_FOR' | 'SPAWNED' | 'LINKED' | 'SPACE' | 'BIG' | 'SUBTASKS' | 'FOCUS';
export interface ReflectReason {
  code: ReasonCode;
  text: string;
}
export interface Eligibility {
  eligible: boolean;
  reasons: ReflectReason[];
  suppressedBy?: 'DAILY' | 'CHILD' | 'CLASS';
}

export type ReflectionState = 'REFLECTED' | 'SKIPPED' | 'NOT_YET' | 'PENDING' | 'NOT_NEEDED';

export type Suggestion =
  | { kind: 'APPEND_SOURCE'; noteId: string; noteTitle: string }
  | { kind: 'APPEND_OTHER'; noteId: string; noteTitle: string }
  | { kind: 'NEW_NOTE'; newNoteTitle: string };

export function truncate(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max - 1).join('') + '…';
}

export function formatMinutes(m: number): string {
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h} giờ` : `${h} giờ ${r} phút`;
}

const ORDER: ReasonCode[] = ['ALWAYS', 'LEARN_FOR', 'SPAWNED', 'LINKED', 'SPACE', 'BIG', 'SUBTASKS', 'FOCUS'];

function reasonText(code: ReasonCode, c: ReflectContext): string {
  const t = (s: string) => truncate(s, REASON_TITLE_MAX);
  switch (code) {
    case 'ALWAYS':
      return 'Bạn đã chọn luôn đúc kết cho mục này';
    case 'LEARN_FOR':
      return `Bạn vừa học để làm «${t((c.learnFor ?? [])[0]?.title ?? '')}». Ghi lại điều vừa học nhé`;
    case 'SPAWNED': {
      const s = c.sources[0];
      return `Sinh ra từ ${s.type === 'NOTE' ? 'ghi chú' : 'tài liệu'} «${t(s.title)}»`;
    }
    case 'LINKED': {
      const more = c.linkedNotes.length - 1;
      return `Có liên kết với ghi chú «${t(c.linkedNotes[0].title)}»` + (more > 0 ? ` và ${more} ghi chú khác` : '');
    }
    case 'SPACE':
      return `Không gian «${t(c.reflectSpaces[0].name)}» bật nhắc đúc kết`;
    case 'BIG':
      return `Việc lớn (ước lượng ${formatMinutes(c.estimatedMinutes ?? 0)})`;
    case 'SUBTASKS':
      return `Có ${c.childCount} việc con`;
    case 'FOCUS':
      return `Đã tập trung ${formatMinutes(c.focusMinutes)} cho việc này`;
  }
}

export function evaluateReflection(c: ReflectContext): Eligibility {
  const none: Eligibility = { eligible: false, reasons: [] };
  if (c.type === 'NOTE' || c.type === 'REFERENCE') return none;
  if (c.type === 'TASK' && c.status !== 'DONE') return none;
  if (c.type === 'EVENT' && !c.ended) return none;
  if (c.pref === 'NEVER') return none;
  if (c.kind === 'CLASS' && c.pref !== 'ALWAYS') return { eligible: false, reasons: [], suppressedBy: 'CLASS' };

  const codes = new Set<ReasonCode>();
  if (c.pref === 'ALWAYS') codes.add('ALWAYS');
  if ((c.learnFor ?? []).length > 0) codes.add('LEARN_FOR');
  if (c.sources.length > 0) codes.add('SPAWNED');
  if (c.linkedNotes.length > 0) codes.add('LINKED');
  if (c.reflectSpaces.length > 0) codes.add('SPACE');
  if (c.type === 'TASK' && (c.estimatedMinutes ?? 0) >= BIG_TASK_MINUTES) codes.add('BIG');
  if (c.type === 'TASK' && c.childCount >= MIN_SUBTASKS) codes.add('SUBTASKS');
  if (c.type === 'TASK' && c.focusMinutes >= FOCUS_MINUTES) codes.add('FOCUS');

  const reasons = ORDER.filter((code) => codes.has(code)).map((code) => ({ code, text: reasonText(code, c) }));

  if (c.pref === 'ALWAYS') return { eligible: true, reasons };
  if (reasons.length === 0) return { eligible: false, reasons };
  if (c.recurrenceFreq === 'DAILY') return { eligible: false, reasons, suppressedBy: 'DAILY' };
  if (c.type === 'TASK' && c.isChild && !codes.has('SPAWNED')) return { eligible: false, reasons, suppressedBy: 'CHILD' };
  return { eligible: true, reasons };
}

export function reflectionState(c: ReflectContext, kinds: KindValue[]): ReflectionState {
  if (kinds.some((k) => k !== 'SKIPPED')) return 'REFLECTED';
  if (kinds.length > 0) return 'SKIPPED';
  if (c.type === 'REFERENCE' || c.type === 'NOTE') return 'NOT_NEEDED';
  if (c.type === 'TASK' && (c.status === 'TODO' || c.status === 'IN_PROGRESS')) return 'NOT_YET';
  if (c.type === 'EVENT' && !c.ended) return 'NOT_YET';
  return evaluateReflection(c).eligible ? 'PENDING' : 'NOT_NEEDED';
}

export function suggestTarget(c: ReflectContext): Suggestion {
  const srcNote = c.sources.find((s) => s.type === 'NOTE');
  if (srcNote) return { kind: 'APPEND_SOURCE', noteId: srcNote.id, noteTitle: srcNote.title };
  if (c.linkedNotes.length > 0) return { kind: 'APPEND_OTHER', noteId: c.linkedNotes[0].id, noteTitle: c.linkedNotes[0].title };
  return { kind: 'NEW_NOTE', newNoteTitle: truncate(`Bài học: ${c.title}`, TITLE_MAX) };
}
