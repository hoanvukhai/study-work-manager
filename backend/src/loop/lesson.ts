// Chèn / gỡ bài học trong ghi chú — HÀM THUẦN (spec/03 L1.6, L1.8).

import { SECTION_HEADING } from './constants';

export type ExperienceType = 'TASK' | 'EVENT' | 'REFERENCE';

const LABEL: Record<ExperienceType, string> = {
  TASK: 'Từ việc',
  EVENT: 'Từ sự kiện',
  REFERENCE: 'Từ tài liệu',
};
const NOTES_LABEL: Record<ExperienceType, string> = {
  TASK: 'Ghi chép khi làm',
  EVENT: 'Ghi chép trong buổi',
  REFERENCE: 'Ghi chép khi đọc',
};

export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** Hạ các tiêu đề cấp 1–3 xuống cấp 4 để không phá cấu trúc mục "Bài học thực hành". */
export function demoteHeadings(text: string): string {
  return text.replace(/^#{1,3}[ \t]+/gm, '#### ');
}

export function buildLessonBody(content: string, objectNotes: string | null, type: ExperienceType): string {
  let body = demoteHeadings(normalizeNewlines(content).trim());
  const notes = objectNotes ? normalizeNewlines(objectNotes).trim() : '';
  if (notes) body += `\n\n**${NOTES_LABEL[type]}:**\n${demoteHeadings(notes)}`;
  return body;
}

export function buildLessonEntry(p: { dateText: string; type: ExperienceType; title: string; body: string }): string {
  const safeTitle = p.title.replace(/\[\[/g, '[').replace(/\]\]/g, ']').replace(/\s+/g, ' ').trim();
  return `### ${p.dateText} · ${LABEL[p.type]}: ${safeTitle}\n${p.body}`;
}

export function appendLesson(description: string | null, entry: string): string {
  const text = normalizeNewlines(description ?? '').replace(/\s+$/, '');
  if (!text) return `${SECTION_HEADING}\n\n${entry}`;
  const lines = text.split('\n');
  const h = lines.findIndex((l) => l.trim() === SECTION_HEADING);
  if (h === -1) return `${text}\n\n${SECTION_HEADING}\n\n${entry}`;
  // Cuối mục = tiêu đề cấp 1–2 kế tiếp (cấp 3 là từng bài học nên không tính)
  let end = lines.length;
  for (let j = h + 1; j < lines.length; j++) {
    if (/^#{1,2}\s/.test(lines[j])) {
      end = j;
      break;
    }
  }
  const before = lines.slice(0, end).join('\n').replace(/\s+$/, '');
  const after = lines.slice(end).join('\n').replace(/^\s+/, '');
  return after ? `${before}\n\n${entry}\n\n${after}` : `${before}\n\n${entry}`;
}

/** Bỏ nguyên mục "Bài học thực hành" (dùng khi chia sẻ công khai: bài học là riêng tư). */
export function stripLessonSection(description: string | null | undefined): string | null {
  if (!description) return description ?? null;
  const lines = normalizeNewlines(description).split('\n');
  const h = lines.findIndex((l) => l.trim() === SECTION_HEADING);
  if (h === -1) return description;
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

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Xoá dòng tiêu đề mục nếu mục không còn bài học nào (không còn dòng "### ") trước tiêu đề cấp 1–2 kế tiếp. */
function dropEmptySection(text: string): string {
  const lines = text.split('\n');
  const h = lines.findIndex((l) => l.trim() === SECTION_HEADING);
  if (h === -1) return text;
  let end = lines.length;
  for (let j = h + 1; j < lines.length; j++) {
    if (/^#{1,2}\s/.test(lines[j])) {
      end = j;
      break;
    }
  }
  const hasEntry = lines.slice(h + 1, end).some((l) => /^###\s/.test(l));
  if (hasEntry) return text;
  lines.splice(h, end - h);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

/** Gỡ khối bài học mới nhất có thân đúng bằng `body`. */
export function removeLessonBlock(description: string | null, body: string): { text: string; removed: boolean } {
  const text = normalizeNewlines(description ?? '');
  const re = new RegExp(`(^|\\n)### [^\\n]*\\n${escapeRegExp(normalizeNewlines(body))}(?=\\n|$)`, 'g');
  let last: RegExpExecArray | null = null;
  for (let m = re.exec(text); m; m = re.exec(text)) last = m;
  if (!last) return { text, removed: false };
  let out = text.slice(0, last.index) + text.slice(last.index + last[0].length);
  out = out.replace(/\n{3,}/g, '\n\n');
  out = dropEmptySection(out);
  return { text: out.replace(/\s+$/, '').replace(/^\s+/, ''), removed: true };
}
