import { BadRequestException } from '@nestjs/common';

// Dựng các buổi học của một lịch — HÀM THUẦN (spec/10 §9.2). Giờ tính theo múi giờ Việt Nam (UTC+7).

export const MAX_SERIES_SESSIONS = 60;
const VN_OFFSET_MS = 7 * 3600 * 1000;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface SessionPlan {
  no: number;
  startAt: Date;
  endAt: Date;
}

/** Thứ trong tuần của một ngày dạng YYYY-MM-DD: 1 = Thứ hai … 7 = Chủ nhật. */
export function weekdayOfDateKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 ? 7 : w;
}

/** Ngày (YYYY-MM-DD) theo giờ Việt Nam của một thời điểm. */
export function vnDateKey(at: Date): string {
  return new Date(at.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Giờ HH:mm theo giờ Việt Nam của một thời điểm. */
export function vnTimeOf(at: Date): string {
  return new Date(at.getTime() + VN_OFFSET_MS).toISOString().slice(11, 16);
}

export function atVn(dateKey: string, time: string): Date {
  return new Date(`${dateKey}T${time}:00+07:00`);
}

export function buildSessions(input: {
  weekdays: number[];
  startTime: string;
  endTime: string;
  fromDate: string;
  toDate: string;
}): SessionPlan[] {
  const { weekdays, startTime, endTime, fromDate, toDate } = input;
  if (!TIME.test(startTime) || !TIME.test(endTime)) throw new BadRequestException('Giờ phải có dạng HH:mm');
  if (!DATE.test(fromDate) || !DATE.test(toDate)) throw new BadRequestException('Ngày phải có dạng YYYY-MM-DD');
  if (endTime <= startTime) throw new BadRequestException('Giờ kết thúc phải sau giờ bắt đầu');
  if (fromDate > toDate) throw new BadRequestException('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc');
  const days = new Set(weekdays);
  if (days.size === 0 || [...days].some((d) => !Number.isInteger(d) || d < 1 || d > 7)) {
    throw new BadRequestException('Hãy chọn ít nhất một thứ trong tuần');
  }

  const out: SessionPlan[] = [];
  const [y, m, d] = fromDate.split('-').map(Number);
  const [y2, m2, d2] = toDate.split('-').map(Number);
  const end = Date.UTC(y2, m2 - 1, d2);
  for (let t = Date.UTC(y, m - 1, d); t <= end; t += 24 * 3600 * 1000) {
    const key = new Date(t).toISOString().slice(0, 10);
    if (!days.has(weekdayOfDateKey(key))) continue;
    out.push({ no: out.length + 1, startAt: atVn(key, startTime), endAt: atVn(key, endTime) });
    if (out.length > MAX_SESSIONS_GUARD) break;
  }
  if (out.length === 0) throw new BadRequestException('Khoảng ngày đã chọn không có buổi nào');
  if (out.length > MAX_SERIES_SESSIONS) throw new BadRequestException(`Một lịch tối đa ${MAX_SERIES_SESSIONS} buổi, hãy rút ngắn khoảng ngày`);
  return out;
}

const MAX_SESSIONS_GUARD = MAX_SERIES_SESSIONS + 1;
