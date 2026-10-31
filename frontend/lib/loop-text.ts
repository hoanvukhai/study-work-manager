// Tách tiêu đề / đoạn trích khi tạo việc từ ghi chú (xem trước ở giao diện).
// GIỮ ĐỒNG BỘ với backend/src/loop/spawn-text.ts.

const TITLE_MAX = 255;
const EXCERPT_MAX = 300;

const normalizeNewlines = (text: string) => text.replace(/\r\n?/g, '\n');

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

/** Các dòng `- [ ] …` / `- [x] …` trong ghi chú. */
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
