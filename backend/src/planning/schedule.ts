// Gợi ý xếp lịch: đặt các việc sắp đến hạn (mỗi việc 60 phút, 30/11) vào khoảng trống trong lịch — HÀM THUẦN (spec/06 B4).
// Mỗi khối dài 25–120 phút, nghỉ 10 phút giữa các khối, phải kết thúc trước hạn chót của việc.

import { APP_TIMEZONE_OFFSET_MIN } from '../common/timezone';

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const OFF = APP_TIMEZONE_OFFSET_MIN * MIN;

export const MIN_BLOCK = 25;
export const MAX_BLOCK = 120;
export const BREAK_MIN = 10;

export interface ScheduleTask {
  id: string;
  title: string;
  estimatedMinutes: number;
  dueDate: Date | null;
}
export interface Interval {
  start: number;
  end: number;
}
export interface ScheduleOptions {
  now: Date;
  days: number;
  /** Phút trong ngày (giờ VN): 8:00 = 480, 22:00 = 1320. */
  dayStartMin: number;
  dayEndMin: number;
}
export interface Block {
  taskId: string;
  start: string;
  end: string;
  reason: string;
}
export interface Unplaced {
  taskId: string;
  minutesLeft: number;
  reason: string;
}

const fmt = (ms: number) => {
  const d = new Date(ms + OFF);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};

/** Trừ một khoảng bận khỏi danh sách khoảng trống (đã sắp tăng dần, không chồng nhau). */
export function subtract(free: Interval[], busy: Interval): Interval[] {
  const out: Interval[] = [];
  for (const f of free) {
    if (busy.end <= f.start || busy.start >= f.end) {
      out.push(f);
      continue;
    }
    if (busy.start > f.start) out.push({ start: f.start, end: busy.start });
    if (busy.end < f.end) out.push({ start: busy.end, end: f.end });
  }
  return out;
}

/** Khoảng làm việc mỗi ngày trong `days` ngày tới, bắt đầu không sớm hơn `now`. */
export function dailyWindows(opts: ScheduleOptions): Interval[] {
  const now = opts.now.getTime();
  const todayStart = Math.floor((now + OFF) / DAY) * DAY - OFF;
  const out: Interval[] = [];
  for (let i = 0; i < opts.days; i++) {
    const start = Math.max(todayStart + i * DAY + opts.dayStartMin * MIN, now);
    const end = todayStart + i * DAY + opts.dayEndMin * MIN;
    if (end - start >= MIN_BLOCK * MIN) out.push({ start, end });
  }
  return out;
}

export function planBlocks(tasks: ScheduleTask[], busy: Interval[], opts: ScheduleOptions): { blocks: Block[]; unplaced: Unplaced[] } {
  let free = dailyWindows(opts);
  for (const b of busy) free = subtract(free, b);

  const blocks: Block[] = [];
  const unplaced: Unplaced[] = [];

  for (const t of tasks) {
    let left = t.estimatedMinutes;
    const limit = t.dueDate ? t.dueDate.getTime() : Infinity;
    while (left > 0) {
      const want = Math.min(left, MAX_BLOCK);
      let placed = false;
      for (let i = 0; i < free.length; i++) {
        const slot = free[i];
        const end = Math.min(slot.end, limit);
        const room = Math.floor((end - slot.start) / MIN);
        // Cần đủ chỗ cho khối muốn đặt, hoặc ít nhất MIN_BLOCK (đặt phần nhỏ hơn); phần còn lại ≥ MIN_BLOCK hoặc là phần cuối
        const len = Math.min(want, room);
        if (len < Math.min(MIN_BLOCK, want)) continue;
        const start = slot.start;
        blocks.push({
          taskId: t.id,
          start: new Date(start).toISOString(),
          end: new Date(start + len * MIN).toISOString(),
          reason: t.dueDate ? `Hạn ${fmt(limit).slice(0, 5)}, còn trống ${fmt(start)}` : `Còn trống ${fmt(start)}`,
        });
        free = subtract(free, { start, end: start + (len + BREAK_MIN) * MIN });
        left -= len;
        placed = true;
        break;
      }
      if (!placed) break;
    }
    if (left > 0) {
      unplaced.push({ taskId: t.id, minutesLeft: left, reason: t.dueDate ? 'Không đủ chỗ trống trước hạn' : 'Không đủ chỗ trống trong khoảng đã chọn' });
    }
  }
  blocks.sort((a, b) => a.start.localeCompare(b.start));
  return { blocks, unplaced };
}
