import type { AppObject } from './objects-api';

type Rule = NonNullable<AppObject['recurrence']>;
const UNIT: Record<Rule['freq'], string> = { DAILY: 'ngày', WEEKLY: 'tuần', MONTHLY: 'tháng' };
const EVERY: Record<Rule['freq'], string> = { DAILY: 'Hằng ngày', WEEKLY: 'Hằng tuần', MONTHLY: 'Hằng tháng' };

/** Luật lặp nói gọn: «Hằng tuần», «2 tuần một lần», kèm «đến 31/12/2026» nếu có ngày kết thúc. */
export function recurrenceText(rule: Rule): string {
  const base = rule.interval > 1 ? `${rule.interval} ${UNIT[rule.freq]} một lần` : EVERY[rule.freq];
  if (!rule.until) return base;
  const d = new Date(rule.until);
  return `${base}, đến ${d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
}
