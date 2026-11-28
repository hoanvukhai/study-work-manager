// Hàm thuần xử lý văn bản ghi chú.

/** Tiêu đề mục "Bài học thực hành" mà phiên bản cũ từng tự chèn vào ghi chú. */
const LEGACY_LESSON_HEADING = '## Bài học thực hành';

const normalizeNewlines = (s: string) => s.replace(/\r\n?/g, '\n');

/**
 * Bỏ nguyên mục "Bài học thực hành" nếu còn sót trong dữ liệu cũ.
 * Hệ thống không còn tự tạo mục này, nhưng ghi chú cũ vẫn có thể chứa nó.
 */
export function stripLessonSection(body: string | null | undefined): string | null {
  if (!body) return body ?? null;
  const lines = normalizeNewlines(body).split('\n');
  const h = lines.findIndex((l) => l.trim() === LEGACY_LESSON_HEADING);
  if (h === -1) return body;
  let end = lines.length;
  for (let j = h + 1; j < lines.length; j++) {
    if (/^#{1,2}\s/.test(lines[j])) {
      end = j;
      break;
    }
  }
  lines.splice(h, end - h);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() || null;
}

/** Bỏ ký hiệu Markdown và mục bài học cũ, gộp khoảng trắng thành văn bản thuần. */
export function stripMarkdown(body: string | null | undefined): string {
  if (!body) return '';
  return (stripLessonSection(body) ?? '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/^[ \t]*\|?(?:[ \t]*:?-+:?[ \t]*\|)+[ \t]*:?-+:?[ \t]*\|?[ \t]*$/gm, ' ')
    .replace(/\|/g, ' ')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/#{1,6}\s+/g, '')
    .replace(/[*_`>~]/g, '')
    .replace(/(^|\s)[-+][ \t]+(\[[ xX]\][ \t]+)?/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Trích đoạn thuần chữ của ghi chú: bỏ ký hiệu Markdown, gộp khoảng trắng, cắt `max` ký tự. */
export function plainExcerpt(body: string | null | undefined, max = 200): string {
  const text = stripMarkdown(body);
  if (!text) return '';
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max - 1).join('').trimEnd() + '…';
}
