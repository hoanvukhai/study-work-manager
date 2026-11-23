/**
 * Phép tính theo ngày (giờ máy) cho Bảng tính và Dòng thời gian (24/11).
 * Dời theo ngày giữ nguyên giờ của hạn: 17:00 dời một ngày vẫn là 17:00.
 */

export const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD' theo giờ máy. */
export function dayKey(v: Date | string | number): string {
  const d = new Date(v);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Đầu ngày (00:00 giờ máy) của thời điểm `v`. */
export function startOfDay(v: Date | string | number): Date {
  const d = new Date(v);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Cộng `n` ngày lịch, giữ giờ (an toàn khi đổi giờ mùa hè). */
export function addDays(v: Date | string | number, n: number): Date {
  const d = new Date(v);
  d.setDate(d.getDate() + n);
  return d;
}

/** Số ngày lịch từ `a` tới `b` (b sau a thì dương). */
export function daysBetween(a: Date | string | number, b: Date | string | number): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY_MS);
}

/** 'YYYY-MM-DD' → Date lúc 00:00 giờ máy; chuỗi sai thì null. */
export function parseDayKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) || dayKey(d) !== key ? null : d;
}

/** Năm hợp lý cho ô ngày (đang gõ dở «0002» thì chưa lưu). */
export function plausibleDay(key: string): boolean {
  const d = parseDayKey(key);
  return !!d && d.getFullYear() >= 2000 && d.getFullYear() <= 2100;
}

/** Đặt lại phần ngày của hạn, giữ giờ; chưa có hạn thì lấy 23:59. */
export function withDay(iso: string | null | undefined, key: string): string | null {
  const day = parseDayKey(key);
  if (!day) return null;
  if (iso) {
    const old = new Date(iso);
    day.setHours(old.getHours(), old.getMinutes(), 0, 0);
  } else {
    day.setHours(23, 59, 0, 0);
  }
  return day.toISOString();
}

/** Ngày bắt đầu của việc: lưu lúc 00:00 giờ máy. */
export function dayStartIso(key: string): string | null {
  const d = parseDayKey(key);
  return d ? d.toISOString() : null;
}

/** Dời một mốc thời gian (ISO) `n` ngày, giữ giờ. */
export function shiftIso(iso: string, n: number): string {
  return addDays(iso, n).toISOString();
}

/** «24/11» hoặc «24/11/2027» khi khác năm nay. */
export function shortDay(v: Date | string | number, now = new Date()): string {
  const d = new Date(v);
  return d.getFullYear() === now.getFullYear() ? `${d.getDate()}/${d.getMonth() + 1}` : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/** «T2», «CN»… */
export const weekdayShort = (d: Date) => WEEKDAY[d.getDay()];
