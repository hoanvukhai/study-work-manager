// Tách tiêu đề / đoạn trích khi tạo việc từ ghi chú — HÀM THUẦN (spec/03 L2.2, spec/06 A1).
// GIỮ ĐỒNG BỘ với frontend/lib/loop-text.ts.

import { EXCERPT_MAX, TITLE_MAX } from './constants';

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** Cắt ở ranh giới từ (nếu có khoảng trắng đủ gần cuối), thêm "…" khi bị cắt. */
export function truncateAtWord(text: string, max: number): string {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  let cut = chars.slice(0, max - 1).join('');
  const lastSpace = cut.lastIndexOf(' ');
  if (lastSpace > max * 0.6) cut = cut.slice(0, lastSpace);
  return cut.replace(/\s+$/, '') + '…';
}

export function stripListPrefix(line: string): string {
  return line.replace(/^(?:[-*+][ \t]+(?:\[[ xX]\][ \t]+)?|\d+[.)][ \t]+)/, '');
}

export function extractTaskTitle(text: string): string {
  const first =
    normalizeNewlines(text)
      .split('\n')
      .map((s) => s.trim())
      .find(Boolean) ?? '';
  let t = stripListPrefix(first)
    .replace(/^#{1,6}[ \t]+/, '')
    .replace(/\[\[([^\]]+)\]\]/g, '$1');
  t = t.replace(/^(\*\*|__)(.+)\1$/, '$2').replace(/^(\*|_)(.+)\1$/, '$2');
  t = t.replace(/\s+/g, ' ').trim();
  return truncateAtWord(t, TITLE_MAX);
}

export function normalizeExcerpt(text: string): string | null {
  const t = normalizeNewlines(text).replace(/\s+/g, ' ').trim();
  return t ? truncateAtWord(t, EXCERPT_MAX) : null;
}

export interface ChecklistLine {
  lineIndex: number;
  checked: boolean;
  text: string;
}

/** Các dòng `- [ ] …` / `- [x] …` (A1). */
export function parseChecklist(description: string | null | undefined): ChecklistLine[] {
  if (!description) return [];
  const out: ChecklistLine[] = [];
  normalizeNewlines(description)
    .split('\n')
    .forEach((line, lineIndex) => {
      const m = /^\s*[-*+]\s+\[( |x|X)\]\s+(.+)$/.exec(line);
      if (m) out.push({ lineIndex, checked: m[1] !== ' ', text: m[2].trim() });
    });
  return out;
}

/** Khoá so khớp dòng checklist với đoạn trích đã lưu (không phân biệt hoa thường). */
export function excerptKey(text: string): string {
  return (normalizeExcerpt(stripListPrefix(text.trim())) ?? '').toLowerCase();
}

/**
 * A1b: đồng bộ dấu tick. Tìm dòng `- [ ] …` khớp đoạn trích `label`; chỉ sửa khi có ĐÚNG MỘT dòng khớp
 * (không có hoặc nhiều dòng thì bỏ qua). Trả null nếu không có gì để đổi.
 */
export function syncChecklistLine(description: string | null | undefined, label: string | null | undefined, done: boolean): string | null {
  if (!description || !label) return null;
  const key = excerptKey(label);
  if (!key) return null;
  const matches = parseChecklist(description).filter((l) => excerptKey(l.text) === key);
  if (matches.length !== 1 || matches[0].checked === done) return null;
  const lines = normalizeNewlines(description).split('\n');
  lines[matches[0].lineIndex] = lines[matches[0].lineIndex].replace(/\[( |x|X)\]/, done ? '[x]' : '[ ]');
  return lines.join('\n');
}
