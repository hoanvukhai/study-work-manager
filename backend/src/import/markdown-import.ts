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

/** Tệp nhận làm ghi chú: Markdown `.md` và văn bản thuần `.txt` (QD-100). */
export const NOTE_FILE_RE = /\.(md|txt)$/i;

/** Tên tệp trong zip có an toàn không (chống zip slip, bỏ tệp ẩn) và có phải `.md` / `.txt` không. */
export function safeNoteFileName(name: string): boolean {
  const n = name.replace(/\\/g, '/');
  if (n.startsWith('/') || /^[a-zA-Z]:/.test(n)) return false;
  if (n.split('/').some((seg) => seg === '..')) return false;
  if (n.split('/').some((seg) => seg.startsWith('.') && seg !== '.')) return false; // .obsidian/, .git/ ...
  return NOTE_FILE_RE.test(n);
}

/**
 * Đọc chữ của tệp: UTF-8 (có hoặc không BOM), hoặc UTF-16 khi có BOM — Notepad trên Windows lưu kiểu «Unicode»
 * là UTF-16 LE (QD-100).
 */
export function decodeNoteText(buf: Buffer): string {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString('utf16le');
  if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    // UTF-16 BE: chép ra (độ dài chẵn) rồi đảo từng cặp byte thành LE
    const even = buf.length - 2 - ((buf.length - 2) % 2);
    return Buffer.from(buf.subarray(2, 2 + even)).swap16().toString('utf16le');
  }
  return buf.toString('utf8');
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
    title = base.replace(NOTE_FILE_RE, '').trim();
  }
  const body = rest.trim();
  if (!title && !body) return null;
  return { title: Array.from(title || 'Không tên').slice(0, 255).join(''), body };
}
