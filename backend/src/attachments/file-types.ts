// Loại tệp được phép đính kèm + kiểm tra chữ ký đầu tệp (magic bytes) — HÀM THUẦN (spec/06 B3).

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_USER_BYTES = 200 * 1024 * 1024;
export const MAX_FILES_PER_OBJECT = 20;

const ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

interface Kind {
  mime: string;
  /** Hiển thị được ngay trong trình duyệt (ảnh, pdf). */
  inline: boolean;
  check: (b: Buffer) => boolean;
}

const startsWith = (b: Buffer, sig: Buffer, at = 0) => b.length >= at + sig.length && b.subarray(at, at + sig.length).equals(sig);
const isText = (b: Buffer) => !b.subarray(0, 1024).includes(0);

export const FILE_KINDS: Record<string, Kind> = {
  pdf: { mime: 'application/pdf', inline: true, check: (b) => startsWith(b, Buffer.from('%PDF')) },
  png: { mime: 'image/png', inline: true, check: (b) => startsWith(b, Buffer.from([0x89, 0x50, 0x4e, 0x47])) },
  jpg: { mime: 'image/jpeg', inline: true, check: (b) => startsWith(b, Buffer.from([0xff, 0xd8, 0xff])) },
  jpeg: { mime: 'image/jpeg', inline: true, check: (b) => startsWith(b, Buffer.from([0xff, 0xd8, 0xff])) },
  gif: { mime: 'image/gif', inline: true, check: (b) => startsWith(b, Buffer.from('GIF8')) },
  webp: { mime: 'image/webp', inline: true, check: (b) => startsWith(b, Buffer.from('RIFF')) && startsWith(b, Buffer.from('WEBP'), 8) },
  txt: { mime: 'text/plain', inline: false, check: isText },
  md: { mime: 'text/markdown', inline: false, check: isText },
  csv: { mime: 'text/csv', inline: false, check: isText },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', inline: false, check: (b) => startsWith(b, ZIP) },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', inline: false, check: (b) => startsWith(b, ZIP) },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', inline: false, check: (b) => startsWith(b, ZIP) },
  zip: { mime: 'application/zip', inline: false, check: (b) => startsWith(b, ZIP) },
};

export function extensionOf(fileName: string): string {
  const m = /\.([A-Za-z0-9]+)$/.exec(fileName);
  return m ? m[1].toLowerCase() : '';
}

/** Trả về loại tệp hợp lệ, hoặc lý do bị từ chối. */
export function classifyFile(fileName: string, head: Buffer): { ok: true; mime: string; inline: boolean } | { ok: false; reason: string } {
  const kind = FILE_KINDS[extensionOf(fileName)];
  if (!kind) return { ok: false, reason: 'Loại tệp không được hỗ trợ' };
  if (!kind.check(head)) return { ok: false, reason: 'Nội dung tệp không khớp với phần mở rộng' };
  return { ok: true, mime: kind.mime, inline: kind.inline };
}

/** multer đọc tên tệp theo latin1; tên tiếng Việt phải giải mã lại thành UTF-8. */
export function fixMulterName(name: string): string {
  try {
    const fixed = Buffer.from(name, 'latin1').toString('utf8');
    return fixed.includes('�') ? name : fixed;
  } catch {
    return name;
  }
}

/** Tên tệp an toàn để hiển thị / đặt trong header (bỏ đường dẫn, ký tự điều khiển). */
export function cleanFileName(name: string): string {
  const base = (name.replace(/\\/g, '/').split('/').pop() ?? 'tep').replace(/[\u0000-\u001f\u007f"]/g, '').trim();
  return Array.from(base || 'tep').slice(0, 255).join('');
}

/** Header Content-Disposition theo RFC 5987 (hỗ trợ tên tiếng Việt). */
export function contentDisposition(kind: 'attachment' | 'inline', fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/[\\"]/g, '_');
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}
