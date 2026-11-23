// Thêm nhanh bằng câu tiếng Việt thường (không cần AI) — HÀM THUẦN (spec/06 A8).
// Ví dụ: "Nộp chương 2 thứ 6 17h !cao @Đồ_án ~2h"
//   → tiêu đề "Nộp chương 2", hạn thứ Sáu gần nhất 17:00 (giờ VN), ưu tiên cao, Không gian "Đồ án", ước lượng 120 phút.
//
// Cú pháp (không phân biệt hoa thường và dấu):
//   Ngày  : hôm nay · mai / ngày mai · kia / ngày kia · thứ 2…thứ 7 / t2…t7 · chủ nhật / cn · tuần sau · cuối tuần · dd/mm · dd/mm/yyyy
//   Giờ   : 17h · 17h30 · 17:30 · 5h chiều · 9 giờ tối · 8h sáng
//   Ưu tiên: !thấp !tb !cao !gấp hoặc !1…!4
//   Không gian: @Tên (gạch dưới = khoảng trắng) hoặc @"Tên có dấu cách" (khớp tiền tố)
//   Ước lượng: ~30p ~45ph ~2h ~1h30
//   Lặp lại (24/11): hằng ngày / hằng tuần / hằng tháng (hoặc «mỗi», «hàng») · mỗi 2 tuần · 2 tuần một lần · cách tuần ·
//                   mỗi thứ 2 (lặp hằng tuần, hạn là thứ 2 gần nhất). Không ghi ngày thì hạn là hôm nay.

import { APP_TIMEZONE_OFFSET_MIN } from '../common/timezone';

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const OFF = APP_TIMEZONE_OFFSET_MIN * MIN;

export type QuickPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type QuickFreq = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface QuickAddResult {
  title: string;
  /** ISO UTC, hoặc null nếu câu không có ngày/giờ. */
  dueDate: string | null;
  priority: QuickPriority | null;
  spaceId: string | null;
  spaceName: string | null;
  estimatedMinutes: number | null;
  /** Luật lặp nhận ra từ câu gõ (24/11); có luật thì luôn có hạn. */
  recurrence: { freq: QuickFreq; interval: number } | null;
  /** Các phần đã nhận ra (để hiện chip xem trước). */
  recognized: { date?: string; time?: string; priority?: string; space?: string; estimate?: string; repeat?: string };
}

export const norm = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

interface Local {
  y: number;
  m: number; // 0–11
  d: number;
  dow: number; // 0 = Chủ nhật
  minutes: number; // phút trong ngày
}

function localParts(ms: number): Local {
  const t = new Date(ms + OFF);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), dow: t.getUTCDay(), minutes: t.getUTCHours() * 60 + t.getUTCMinutes() };
}

/** Thời điểm UTC của một mốc giờ địa phương (VN). */
function fromLocal(y: number, m: number, d: number, minutes: number): number {
  return Date.UTC(y, m, d) + minutes * MIN - OFF;
}

const PRIORITY_MAP: Record<string, QuickPriority> = {
  thap: 'LOW', '1': 'LOW',
  tb: 'MEDIUM', '2': 'MEDIUM',
  cao: 'HIGH', '3': 'HIGH',
  gap: 'URGENT', '4': 'URGENT',
};
const PRIORITY_VI: Record<QuickPriority, string> = { LOW: 'Thấp', MEDIUM: 'Trung bình', HIGH: 'Cao', URGENT: 'Khẩn cấp' };
const WEEKDAY_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

interface TimeMatch {
  len: number;
  h: number;
  m: number;
}
interface DateMatch {
  len: number;
  kind: 'offset' | 'weekday' | 'explicit';
  offsetDays?: number;
  weekday?: number;
  y?: number;
  mo?: number;
  d?: number;
}

function applyPeriod(h: number, period: string | undefined): number {
  if (!period) return h;
  if ((period === 'chieu' || period === 'toi') && h >= 1 && h <= 11) return h + 12;
  if (period === 'trua' && h >= 1 && h <= 3) return h + 12;
  return h;
}

function matchTime(toks: string[], i: number): TimeMatch | null {
  const t = toks[i];
  let h: number;
  let m = 0;
  let len = 1;
  let r: RegExpExecArray | null;
  if ((r = /^(\d{1,2})h(\d{2})?$/.exec(t))) {
    h = Number(r[1]);
    m = r[2] ? Number(r[2]) : 0;
  } else if ((r = /^(\d{1,2}):(\d{2})$/.exec(t))) {
    h = Number(r[1]);
    m = Number(r[2]);
  } else if (/^\d{1,2}$/.test(t) && toks[i + 1] === 'gio') {
    h = Number(t);
    len = 2;
  } else return null;
  const period = ['sang', 'chieu', 'toi', 'trua'].includes(toks[i + len]) ? toks[i + len] : undefined;
  if (period) len += 1;
  h = applyPeriod(h, period);
  if (h > 23 || m > 59) return null;
  return { len, h, m };
}

function matchDate(toks: string[], i: number): DateMatch | null {
  const t = toks[i];
  const next = toks[i + 1];
  if (t === 'hom' && next === 'nay') return { len: 2, kind: 'offset', offsetDays: 0 };
  if (t === 'ngay' && next === 'mai') return { len: 2, kind: 'offset', offsetDays: 1 };
  if (t === 'ngay' && next === 'kia') return { len: 2, kind: 'offset', offsetDays: 2 };
  if (t === 'mai') return { len: 1, kind: 'offset', offsetDays: 1 };
  if (t === 'kia') return { len: 1, kind: 'offset', offsetDays: 2 };
  let r: RegExpExecArray | null;
  if (t === 'thu' && next && /^[2-7]$/.test(next)) return { len: 2, kind: 'weekday', weekday: Number(next) - 1 };
  if ((r = /^t([2-7])$/.exec(t))) return { len: 1, kind: 'weekday', weekday: Number(r[1]) - 1 };
  if (t === 'chu' && next === 'nhat') return { len: 2, kind: 'weekday', weekday: 0 };
  if (t === 'cn') return { len: 1, kind: 'weekday', weekday: 0 };
  if (t === 'cuoi' && next === 'tuan') return { len: 2, kind: 'weekday', weekday: 6 };
  if (t === 'tuan' && next === 'sau') return { len: 2, kind: 'offset', offsetDays: -1 }; // -1 = thứ Hai tuần sau
  if ((r = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(t))) {
    const d = Number(r[1]);
    const mo = Number(r[2]);
    if (d < 1 || d > 31 || mo < 1 || mo > 12) return null;
    return { len: 1, kind: 'explicit', d, mo: mo - 1, y: r[3] ? Number(r[3]) : undefined };
  }
  return null;
}

const UNIT: Record<string, QuickFreq> = { ngay: 'DAILY', tuan: 'WEEKLY', thang: 'MONTHLY' };
const UNIT_VI: Record<QuickFreq, string> = { DAILY: 'ngày', WEEKLY: 'tuần', MONTHLY: 'tháng' };
const EVERY_VI: Record<QuickFreq, string> = { DAILY: 'Hằng ngày', WEEKLY: 'Hằng tuần', MONTHLY: 'Hằng tháng' };
const isWeekdayStart = (t?: string) => t === 'thu' || t === 'chu' || t === 'cn' || (!!t && /^t[2-7]$/.test(t));

/** Cụm lặp lại bắt đầu ở từ thứ i. `len` là số từ bị dùng (với «mỗi thứ 2» chỉ dùng «mỗi», còn «thứ 2» để phần ngày đọc). */
function matchRepeat(toks: string[], i: number): { len: number; freq: QuickFreq; interval: number } | null {
  const [t, n1, n2, n3] = [toks[i], toks[i + 1], toks[i + 2], toks[i + 3]];
  const num = (s?: string) => (s && /^\d{1,2}$/.test(s) && Number(s) >= 1 && Number(s) <= 52 ? Number(s) : null);
  if ((t === 'hang' || t === 'moi') && n1 && UNIT[n1]) return { len: 2, freq: UNIT[n1], interval: 1 };
  if (t === 'moi' && num(n1) && n2 && UNIT[n2]) return { len: 3, freq: UNIT[n2], interval: num(n1)! };
  if (num(t) && n1 && UNIT[n1] && (n2 === 'mot' || n2 === '1') && n3 === 'lan') return { len: 4, freq: UNIT[n1], interval: num(t)! };
  if (t === 'cach' && (n1 === 'ngay' || n1 === 'tuan')) return { len: 2, freq: UNIT[n1], interval: 2 };
  if (t === 'moi' && isWeekdayStart(n1)) return { len: 1, freq: 'WEEKLY', interval: 1 };
  return null;
}

export function parseQuickAdd(input: string, now: Date, spaces: { id: string; name: string }[] = []): QuickAddResult {
  let rest = input;
  const recognized: QuickAddResult['recognized'] = {};
  let spaceId: string | null = null;
  let spaceName: string | null = null;
  let estimatedMinutes: number | null = null;
  let priority: QuickPriority | null = null;

  // Không gian: @Tên hoặc @"Tên có dấu cách" — không khớp thì giữ nguyên trong tiêu đề (không mất chữ âm thầm)
  const sm = /@"([^"]+)"|@(\S+)/.exec(rest);
  if (sm) {
    const target = norm((sm[1] ?? sm[2]).replace(/_/g, ' ')).trim();
    const found = target ? spaces.find((s) => norm(s.name).startsWith(target)) : undefined;
    if (found) {
      spaceId = found.id;
      spaceName = found.name;
      recognized.space = found.name;
      rest = rest.replace(sm[0], ' ');
    }
  }

  // Ước lượng: ~30p ~45ph ~2h ~1h30 ~45
  const em = /~\s*(?:(\d+)\s*(?:h|giờ)(?:\s*(\d{1,2}))?|(\d+)\s*(?:phút|ph|p)?)(?![\p{L}\d])/iu.exec(rest);
  if (em) {
    const minutes = em[1] !== undefined ? Number(em[1]) * 60 + (em[2] ? Number(em[2]) : 0) : Number(em[3]);
    if (minutes >= 1 && minutes <= 10080) {
      estimatedMinutes = minutes;
      recognized.estimate = minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? String(minutes % 60).padStart(2, '0') : ''}` : `${minutes}p`;
      rest = rest.replace(em[0], ' ');
    }
  }

  // Ưu tiên: !thấp !tb !cao !gấp !1…!4
  const pm = /(^|\s)!(thấp|thap|tb|cao|gấp|gap|[1-4])(?=\s|$)/iu.exec(rest);
  if (pm) {
    const p = PRIORITY_MAP[norm(pm[2])];
    if (p) {
      priority = p;
      recognized.priority = PRIORITY_VI[p];
      rest = rest.replace(pm[0], pm[1] || ' ');
    }
  }

  // Ngày và giờ: quét theo từng từ, chỉ lấy lần xuất hiện đầu tiên của mỗi loại
  const words = rest.split(/\s+/).filter(Boolean);
  const toks = words.map(norm);
  const used = new Array(words.length).fill(false);
  let time: TimeMatch | null = null;
  let date: DateMatch | null = null;
  // Lặp lại: đọc trước ngày, giờ để «2» trong «mỗi 2 tuần» không bị hiểu thành gì khác
  let recurrence: QuickAddResult['recurrence'] = null;
  for (let i = 0; i < toks.length && !recurrence; i++) {
    const rm = matchRepeat(toks, i);
    if (rm) {
      recurrence = { freq: rm.freq, interval: rm.interval };
      for (let k = 0; k < rm.len; k++) used[i + k] = true;
    }
  }
  if (recurrence) recognized.repeat = recurrence.interval > 1 ? `${recurrence.interval} ${UNIT_VI[recurrence.freq]} một lần` : EVERY_VI[recurrence.freq];
  for (let i = 0; i < toks.length && !time; i++) {
    if (used[i]) continue;
    const tm = matchTime(toks, i);
    if (tm) {
      time = tm;
      for (let k = 0; k < tm.len; k++) used[i + k] = true;
    }
  }
  for (let i = 0; i < toks.length && !date; i++) {
    if (used[i]) continue;
    const dm = matchDate(toks, i);
    if (dm && !used.slice(i, i + dm.len).some(Boolean)) {
      date = dm;
      for (let k = 0; k < dm.len; k++) used[i + k] = true;
    }
  }

  let dueDate: string | null = null;
  // Lặp lại mà không ghi ngày giờ: hạn là hôm nay (việc lặp phải có hạn)
  if (recurrence && !date && !time) {
    const nowL = localParts(now.getTime());
    const at = fromLocal(nowL.y, nowL.m, nowL.d, 23 * 60 + 59);
    dueDate = new Date(at).toISOString();
    recognized.date = `${WEEKDAY_VI[nowL.dow]} ${String(nowL.d).padStart(2, '0')}/${String(nowL.m + 1).padStart(2, '0')}`;
  }
  if (date || time) {
    const nowL = localParts(now.getTime());
    const timeMin = time ? time.h * 60 + time.m : null;
    let target: { y: number; m: number; d: number };

    if (!date) {
      // Có giờ, không có ngày: hôm nay; giờ đã qua thì ngày mai
      const base = timeMin! > nowL.minutes ? 0 : 1;
      const t = localParts(fromLocal(nowL.y, nowL.m, nowL.d, 0) + base * DAY);
      target = { y: t.y, m: t.m, d: t.d };
    } else if (date.kind === 'explicit') {
      let y = date.y ?? nowL.y;
      if (date.y === undefined) {
        const candidate = fromLocal(y, date.mo!, date.d!, 0);
        const todayStart = fromLocal(nowL.y, nowL.m, nowL.d, 0);
        if (candidate < todayStart - 7 * DAY) y += 1; // ngày đã qua hơn 7 ngày → năm sau
      }
      target = { y, m: date.mo!, d: date.d! };
    } else {
      let diff: number;
      if (date.kind === 'offset') {
        diff = date.offsetDays === -1 ? (8 - nowL.dow) % 7 || 7 : date.offsetDays!;
      } else {
        diff = (date.weekday! - nowL.dow + 7) % 7;
        // Đúng hôm nay mà không ghi giờ, hoặc giờ đã qua → tuần sau
        if (diff === 0 && (timeMin === null || timeMin <= nowL.minutes)) diff = 7;
      }
      const t = localParts(fromLocal(nowL.y, nowL.m, nowL.d, 0) + diff * DAY);
      target = { y: t.y, m: t.m, d: t.d };
    }

    const at = fromLocal(target.y, target.m, target.d, timeMin ?? 23 * 60 + 59);
    dueDate = new Date(at).toISOString();
    const lp = localParts(at);
    recognized.date = `${WEEKDAY_VI[lp.dow]} ${String(lp.d).padStart(2, '0')}/${String(lp.m + 1).padStart(2, '0')}`;
    if (timeMin !== null) recognized.time = `${String(time!.h).padStart(2, '0')}:${String(time!.m).padStart(2, '0')}`;
  }

  const title = words.filter((_, i) => !used[i]).join(' ').trim();
  return { title, dueDate, priority, spaceId, spaceName, estimatedMinutes, recurrence, recognized };
}
