// Hàm xử lý ngày giờ theo MÚI GIỜ CỦA NGƯỜI DÙNG.
// Không dùng toISOString().slice()/split() để hiển thị vì toISOString luôn trả giờ UTC
// (lệch 7 tiếng ở Việt Nam → hạn chót bị lùi mỗi lần lưu, lịch hiện sai ngày).

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO từ server → giá trị cho <input type="datetime-local"> (giờ địa phương). */
export function isoToLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Giá trị <input type="datetime-local"> (giờ địa phương) → ISO UTC để gửi server. */
export function localInputToIso(value?: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Khoá ngày YYYY-MM-DD theo giờ địa phương của một Date. */
export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Khoá ngày YYYY-MM-DD (giờ địa phương) của một chuỗi ISO từ server. */
export function isoToLocalDateKey(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : localDateKey(d);
}

// ---- Hiển thị kiểu Việt (spec/09): "T3 03/11 · 10:04", "mai", "còn 2 ngày", "quá hạn 1 ngày" ----
const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "T3 03/11" (kèm " · 10:04" nếu có giờ khác 00:00/23:59). */
export function formatDue(iso?: string | null, withTime = true): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const base = `${WEEKDAY[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  const hasTime = !(d.getHours() === 23 && d.getMinutes() === 59) && !(d.getHours() === 0 && d.getMinutes() === 0);
  return withTime && hasTime ? `${base} · ${pad(d.getHours())}:${pad(d.getMinutes())}` : base;
}

/**
 * Giờ hiển thị «HH:MM» của việc hoặc sự kiện, hoặc `null` nếu là mục cả ngày / hạn chỉ có ngày (TQ-1).
 * Cùng luật với `isDateOnly` và `allDay` ở `TimeCalendar`.
 */
export function timeOfItem(o: { type: string; dueDate?: string | null; startAt?: string | null; endAt?: string | null }): string | null {
  if (o.type === 'EVENT') {
    if (!o.startAt) return null;
    const s = new Date(o.startAt);
    if (Number.isNaN(s.getTime())) return null;
    const e = o.endAt ? new Date(o.endAt) : null;
    const allDay = s.getHours() === 0 && s.getMinutes() === 0 && (!e || (e.getHours() === 23 && e.getMinutes() === 59));
    return allDay ? null : `${pad(s.getHours())}:${pad(s.getMinutes())}`;
  }
  if (!o.dueDate) return null;
  const d = new Date(o.dueDate);
  if (Number.isNaN(d.getTime())) return null;
  const dateOnly = (d.getHours() === 23 && d.getMinutes() === 59) || (d.getHours() === 0 && d.getMinutes() === 0);
  return dateOnly ? null : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Số ngày lệch so với hôm nay (âm = đã qua). */
export function daysFromToday(iso?: string | null, now: Date = new Date()): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return Math.round((startOfDay(d) - startOfDay(now)) / 86400000);
}

/** "hôm nay" · "mai" · "còn 3 ngày" · "quá hạn 2 ngày". */
export function relativeDue(iso?: string | null, now: Date = new Date()): { text: string; tone: 'late' | 'soon' | 'normal' } | null {
  const n = daysFromToday(iso, now);
  if (n === null) return null;
  if (n < 0) return { text: `quá hạn ${-n} ngày`, tone: 'late' };
  if (n === 0) return { text: 'hôm nay', tone: 'soon' };
  if (n === 1) return { text: 'mai', tone: 'soon' };
  return { text: `còn ${n} ngày`, tone: n <= 3 ? 'soon' : 'normal' };
}

/** Nhóm hiển thị trong danh sách việc. */
export type DueGroup = 'late' | 'today' | 'week' | 'later' | 'none';
export function dueGroup(iso?: string | null, now: Date = new Date()): DueGroup {
  const n = daysFromToday(iso, now);
  if (n === null) return 'none';
  if (n < 0) return 'late';
  if (n <= 1) return 'today';
  if (n <= 7) return 'week';
  return 'later';
}

/**
 * Ngày 'YYYY-MM-DD' (+ giờ 'HH:mm' nếu có) theo giờ địa phương → ISO để gửi máy chủ.
 * Không có giờ = 23:59: hạn chỉ có ngày, cùng quy ước với máy chủ khi phân tích câu gõ («mai», «thứ 6»).
 */
export function dayToIso(day: string, time?: string | null): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const t = time ? /^(\d{1,2}):(\d{2})$/.exec(time) : null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), t ? Number(t[1]) : 23, t ? Number(t[2]) : 59);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Giờ gõ tay: "14:30" · "14h30" · "14h" · "9" → "HH:mm"; rỗng → ''; không hiểu → null. */
export function parseTime(text: string): string | null {
  const t = text.trim().toLowerCase();
  if (!t) return '';
  const m = /^(\d{1,2})\s*(?:[:h.]|giờ)?\s*(\d{2})?\s*(?:p|phút)?$/.exec(t);
  if (!m) return null;
  const h = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 0;
  if (h > 23 || mm > 59) return null;
  return `${pad(h)}:${pad(mm)}`;
}

/** 90 → "1 giờ 30 phút". */
/**
 * Dời hạn sang hôm nay hoặc mai, giữ giờ cũ (17:00 vẫn là 17:00; hạn chỉ có ngày vẫn là 23:59).
 * Sang hôm nay mà giờ cũ đã qua thì đặt cuối ngày (23:59) để việc không còn quá hạn ngay.
 */
export function moveDue(iso: string | null | undefined, target: 'today' | 'tomorrow', now: Date = new Date()): string {
  const old = iso ? new Date(iso) : null;
  const d = new Date(now);
  if (target === 'tomorrow') d.setDate(d.getDate() + 1);
  d.setHours(old ? old.getHours() : 23, old ? old.getMinutes() : 59, 0, 0);
  if (target === 'today' && d.getTime() <= now.getTime()) d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

/** Hạn rơi vào ngày trước hôm nay (không tính giờ). */
export function beforeToday(iso: string | null | undefined, now: Date = new Date()): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return d.getTime() < start.getTime();
}

/**
 * Thời lượng gõ tay → số phút. Hiểu: «90», «90p», «45 phút», «2h», «2 giờ», «1,5h», «1h30», «1g30», «1h 30p», «2 tiếng».
 * Không hiểu thì trả null.
 */
export function parseMinutes(text: string): number | null {
  const s = text.trim().toLowerCase().replace(',', '.').replace(/\s+/g, '');
  if (!s) return null;
  const H = '(?:h|g|gio|giờ|tieng|tiếng)';
  const M = '(?:p|ph|phut|phút|m|min)';
  let m = new RegExp(`^(\\d+)${M}?$`).exec(s);
  if (m) return Number(m[1]);
  m = new RegExp(`^(\\d+(?:\\.\\d+)?)${H}$`).exec(s);
  if (m) return Math.round(Number(m[1]) * 60);
  m = new RegExp(`^(\\d+)${H}(\\d+)${M}?$`).exec(s);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  return null;
}

/** Số phút → chữ gọn để sửa lại trong ô: «45p», «2h», «1h30», «2h05». */
export function shortMinutes(m?: number | null): string {
  if (!m) return '';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`) : `${r}p`;
}

export function formatMinutes(m?: number | null): string {
  if (!m) return '';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h} giờ ${r} phút` : `${h} giờ`) : `${r} phút`;
}
