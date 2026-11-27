// Nhập Markdown / Obsidian — HÀM THUẦN (spec/06 B7).

export const MAX_FILES = 500;
export const MAX_ZIP_BYTES = 5 * 1024 * 1024;
export const MAX_UNZIPPED_BYTES = 20 * 1024 * 1024;
/** Tổng dung lượng một lần tải lên để nhập (A-3, QD-98): multer giữ mọi tệp trong RAM nên phải có trần tổng. */
export const MAX_IMPORT_REQUEST_BYTES = 25 * 1024 * 1024;
/** Số mục tối đa trong một tệp zip (đọc mục lục trước khi giải nén). */
export const MAX_ZIP_ENTRIES = 2000;
export const MAX_NOTE_CHARS = 100000;

export interface ParsedNote {
  title: string;
  /** Nội dung ghi chú (QD-76: cột `body`). */
  body: string;
}

/** Tên tệp trong zip có an toàn không (chống zip slip) và có phải `.md` không. */
export function safeMarkdownName(name: string): boolean {
  const n = name.replace(/\\/g, '/');
  if (n.startsWith('/') || /^[a-zA-Z]:/.test(n)) return false;
  if (n.split('/').some((seg) => seg === '..')) return false;
  if (n.split('/').some((seg) => seg.startsWith('.') && seg !== '.')) return false; // .obsidian/, .git/ ...
  return /\.md$/i.test(n);
}

/** Bỏ khối YAML front-matter ở đầu tệp. */
export function stripFrontMatter(text: string): string {
  const t = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const m = /^---\n[\s\S]*?\n---[ \t]*(?:\n|$)/.exec(t);
  return m ? t.slice(m[0].length) : t;
}

/** Tiêu đề lấy từ `# H1` đầu tiên (và bỏ dòng đó khỏi nội dung), không có thì lấy tên tệp. */
export function parseMarkdownNote(fileName: string, raw: string): ParsedNote | null {
  const text = stripFrontMatter(raw);
  const lines = text.split('\n');
  const h1 = lines.findIndex((l) => /^#\s+\S/.test(l));
  let title = '';
  let rest = text;
  if (h1 !== -1 && lines.slice(0, h1).every((l) => !l.trim())) {
    title = lines[h1].replace(/^#\s+/, '').trim();
    rest = lines.slice(h1 + 1).join('\n');
  }
  if (!title) {
    const base = fileName.replace(/\\/g, '/').split('/').pop() ?? fileName;
    title = base.replace(/\.md$/i, '').trim();
  }
  const body = rest.trim();
  if (!title && !body) return null;
  return { title: Array.from(title || 'Không tên').slice(0, 255).join(''), body };
}
