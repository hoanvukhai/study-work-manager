// Nhập Markdown / Obsidian — HÀM THUẦN (spec/06 B7).

export const MAX_FILES = 500;
export const MAX_ZIP_BYTES = 5 * 1024 * 1024;
export const MAX_UNZIPPED_BYTES = 20 * 1024 * 1024;
export const MAX_NOTE_CHARS = 100000;

export interface ParsedNote {
  title: string;
  description: string;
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
  const body = stripFrontMatter(raw);
  const lines = body.split('\n');
  const h1 = lines.findIndex((l) => /^#\s+\S/.test(l));
  let title = '';
  let rest = body;
  if (h1 !== -1 && lines.slice(0, h1).every((l) => !l.trim())) {
    title = lines[h1].replace(/^#\s+/, '').trim();
    rest = lines.slice(h1 + 1).join('\n');
  }
  if (!title) {
    const base = fileName.replace(/\\/g, '/').split('/').pop() ?? fileName;
    title = base.replace(/\.md$/i, '').trim();
  }
  const description = rest.trim();
  if (!title && !description) return null;
  if (!description && !title) return null;
  return { title: Array.from(title || 'Không tên').slice(0, 255).join(''), description };
}
