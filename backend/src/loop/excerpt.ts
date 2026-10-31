// Trích đoạn thuần chữ của một ghi chú để hiện trong thẻ (Kho tri thức) — HÀM THUẦN.

import { SECTION_HEADING } from './constants';

/** Bỏ mục "Bài học thực hành" và ký hiệu Markdown, gộp khoảng trắng, cắt `max` ký tự. */
export function plainExcerpt(description: string | null | undefined, max = 200): string {
  if (!description) return '';
  const lines = description.replace(/\r\n?/g, '\n').split('\n');
  const kept: string[] = [];
  let inLessons = false;
  for (const line of lines) {
    if (line.trim() === SECTION_HEADING) {
      inLessons = true;
      continue;
    }
    if (inLessons && /^#{1,2}\s/.test(line)) inLessons = false; // hết mục bài học
    if (!inLessons) kept.push(line);
  }
  const text = kept
    .join(' ')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/#{1,6}\s+/g, '')
    .replace(/[*_`>~]/g, '')
    .replace(/(^|\s)[-+][ \t]+(\[[ xX]\][ \t]+)?/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max - 1).join('').trimEnd() + '…';
}
