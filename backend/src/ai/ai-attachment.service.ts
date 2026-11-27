import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { openZip, readEntryCapped, ZipTooLargeError } from '../common/zip-safe';

export type AiAttachmentKind = 'image' | 'pdf' | 'text';

export interface StoredAiAttachment {
  id: string;
  userId: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AiAttachmentKind;
  /** Có mặt khi kind === 'image' | 'pdf' */
  base64?: string;
  /** Có mặt khi kind === 'text' (.docx, .md, .txt, .csv) */
  text?: string;
  extractedChars?: number;
  truncated?: boolean;
  expiresAt: number;
}

export interface UploadedAttachmentDto {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AiAttachmentKind;
  extractedChars?: number;
  truncated?: boolean;
}

export const MAX_ATTACHMENTS_PER_MESSAGE = 3;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOC_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_DOC_CHARS = 20_000;
const ATTACHMENT_TTL_MS = 20 * 60 * 1000; // 20 phút
const MAX_CACHED_PER_USER = 12;
/** Giới hạn bộ nhớ giữ tệp đính kèm (QD-93, S-2): mỗi người và cả máy chủ (VPS 2 GB). */
export const MAX_STORED_BYTES_PER_USER = 40 * 1024 * 1024;
export const MAX_STORED_BYTES_TOTAL = 200 * 1024 * 1024;
/** `.docx` là tệp zip: giới hạn số mục và dung lượng `word/document.xml` sau giải nén (chống «bom zip»). */
const MAX_DOCX_ENTRIES = 2000;
const MAX_DOCX_XML_BYTES = 25 * 1024 * 1024;

const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const IMAGE_EXT_TO_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};
const TEXT_EXTS = new Set(['.txt', '.md', '.csv']);

/** Nhận ra ảnh thật theo các byte đầu tệp (không tin đuôi tệp hay loại do trình duyệt gửi). */
export function sniffImageMime(buf: Buffer): string | null {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  return null;
}

/** Bộ nhớ ước tính của một tệp đang giữ (chuỗi base64 1 byte/ký tự, văn bản tiếng Việt 2 byte/ký tự). */
function memoryOf(item: StoredAiAttachment): number {
  return (item.base64?.length ?? 0) + (item.text?.length ?? 0) * 2 + 256;
}

/** Sửa lỗi tên tệp tiếng Việt bị Multer/Busboy giải mã theo Latin-1. */
export function normalizeOriginalName(raw: string | undefined): string {
  const fallback = 'tep-dinh-kem';
  if (!raw || !raw.trim()) return fallback;
  let decoded = raw.trim();
  // Nếu chuỗi có các byte cao kiểu mojibake Latin-1 của UTF-8 tiếng Việt thì chuyển lại UTF-8
  if (/[\u0080-\u00ff]/.test(decoded) && !/[\u0100-\uffff]/.test(decoded)) {
    try {
      const utf8 = Buffer.from(decoded, 'latin1').toString('utf8');
      if (!utf8.includes('\ufffd')) decoded = utf8;
    } catch {
      /* giữ nguyên nếu không đổi được */
    }
  }
  return decoded.replace(/[\r\n\t]/g, ' ').slice(0, 140) || fallback;
}

function extOf(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Bóc văn bản sạch + cấu trúc hàng/cột từ tệp Word `.docx` bằng AdmZip (không cần thư viện nặng). */
export function extractDocxPlainText(buffer: Buffer): string {
  let zip: ReturnType<typeof openZip>;
  try {
    zip = openZip(buffer, MAX_DOCX_ENTRIES);
  } catch {
    throw new BadRequestException('Tệp Word (.docx) bị hỏng hoặc không đúng định dạng');
  }
  const entry = zip.getEntry('word/document.xml');
  if (!entry) {
    throw new BadRequestException('Không đọc được nội dung bên trong tệp .docx');
  }
  let xml: string;
  try {
    xml = readEntryCapped(entry, MAX_DOCX_XML_BYTES).toString('utf8');
  } catch (e) {
    if (e instanceof ZipTooLargeError) throw new BadRequestException('Nội dung tệp Word quá lớn sau khi giải nén (tối đa 25 MB)');
    throw new BadRequestException('Không đọc được nội dung bên trong tệp .docx');
  }
  const structured = xml
    .replace(/<w:tab\b[^>]*\/>/gi, '\t')
    .replace(/<w:(?:br|cr)\b[^>]*\/>/gi, '\n')
    .replace(/<\/w:tc>/gi, ' | ')
    .replace(/<\/w:tr>/gi, '\n')
    .replace(/<\/w:p>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  return decodeXmlEntities(structured)
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

@Injectable()
export class AiAttachmentService {
  private readonly store = new Map<string, StoredAiAttachment>();
  /** Giới hạn bộ nhớ đang dùng (test có thể đặt nhỏ lại). */
  limits = { perUserBytes: MAX_STORED_BYTES_PER_USER, totalBytes: MAX_STORED_BYTES_TOTAL };

  private sweepExpired(now = Date.now()) {
    for (const [id, item] of this.store.entries()) {
      if (item.expiresAt <= now) this.store.delete(id);
    }
  }

  /**
   * Lưu một tệp sau khi kiểm giới hạn bộ nhớ (QD-93, S-2): mỗi người tối đa MAX_CACHED_PER_USER tệp và
   * MAX_STORED_BYTES_PER_USER (bỏ dần tệp cũ nhất của chính người đó); cả máy chủ tối đa MAX_STORED_BYTES_TOTAL
   * (không bỏ tệp của người khác, báo bận để thử lại sau).
   */
  private put(item: StoredAiAttachment) {
    const size = memoryOf(item);
    const mine = Array.from(this.store.values())
      .filter((x) => x.userId === item.userId)
      .sort((a, b) => a.expiresAt - b.expiresAt);
    let mineBytes = mine.reduce((n, x) => n + memoryOf(x), 0);
    while (mine.length > 0 && (mine.length >= MAX_CACHED_PER_USER || mineBytes + size > this.limits.perUserBytes)) {
      const oldest = mine.shift()!;
      this.store.delete(oldest.id);
      mineBytes -= memoryOf(oldest);
    }
    let total = 0;
    for (const x of this.store.values()) total += memoryOf(x);
    if (total + size > this.limits.totalBytes) {
      throw new ServiceUnavailableException('Máy chủ đang giữ nhiều tệp đính kèm, hãy thử lại sau ít phút');
    }
    this.store.set(item.id, item);
  }

  ingestFiles(
    userId: string,
    files: Array<{ originalname?: string; mimetype?: string; size?: number; buffer?: Buffer }> | undefined,
  ): { items: UploadedAttachmentDto[] } {
    if (!files || files.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất một tệp để đính kèm');
    }
    if (files.length > MAX_ATTACHMENTS_PER_MESSAGE) {
      throw new BadRequestException(`Mỗi lượt chỉ đính kèm tối đa ${MAX_ATTACHMENTS_PER_MESSAGE} tệp`);
    }

    const now = Date.now();
    this.sweepExpired(now);

    const out: UploadedAttachmentDto[] = [];
    for (const f of files) {
      const buf = f.buffer;
      if (!buf || buf.length === 0) {
        throw new BadRequestException('Tệp tải lên đang rỗng');
      }
      const name = normalizeOriginalName(f.originalname);
      const ext = extOf(name);
      const rawMime = (f.mimetype ?? '').toLowerCase().trim();

      // 1. Nhóm Ảnh (PNG, JPG, WEBP): loại ảnh lấy theo byte đầu tệp, không theo đuôi tệp
      const claimedImage = IMAGE_MIMES.has(rawMime) ? rawMime : IMAGE_EXT_TO_MIME[ext];
      if (claimedImage) {
        if (buf.length > MAX_IMAGE_BYTES) {
          throw new BadRequestException(`Ảnh «${name}» vượt quá giới hạn 5 MB`);
        }
        const imgMime = sniffImageMime(buf);
        if (!imgMime) {
          throw new BadRequestException(`Tệp «${name}» không phải ảnh PNG, JPG hoặc WEBP hợp lệ`);
        }
        const id = randomUUID();
        this.put({
          id,
          userId,
          name,
          mimeType: imgMime,
          size: buf.length,
          kind: 'image',
          base64: buf.toString('base64'),
          expiresAt: now + ATTACHMENT_TTL_MS,
        });
        out.push({ id, name, mimeType: imgMime, size: buf.length, kind: 'image' });
        continue;
      }

      // 2. Nhóm PDF
      if (rawMime === 'application/pdf' || ext === '.pdf') {
        if (buf.length > MAX_DOC_BYTES) {
          throw new BadRequestException(`Tệp PDF «${name}» vượt quá giới hạn 8 MB`);
        }
        const head = buf.subarray(0, 5).toString('ascii');
        if (head !== '%PDF-') {
          throw new BadRequestException(`Tệp «${name}» không phải tệp PDF hợp lệ`);
        }
        const id = randomUUID();
        this.put({
          id,
          userId,
          name,
          mimeType: 'application/pdf',
          size: buf.length,
          kind: 'pdf',
          base64: buf.toString('base64'),
          expiresAt: now + ATTACHMENT_TTL_MS,
        });
        out.push({ id, name, mimeType: 'application/pdf', size: buf.length, kind: 'pdf' });
        continue;
      }

      // 3. Nhóm Word (.docx)
      if (
        ext === '.docx' ||
        rawMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        if (buf.length > MAX_DOC_BYTES) {
          throw new BadRequestException(`Tệp Word «${name}» vượt quá giới hạn 8 MB`);
        }
        const extracted = extractDocxPlainText(buf);
        if (!extracted) {
          throw new BadRequestException(
            `Tệp Word «${name}» không có văn bản đọc được (nếu là bản scan ảnh, hãy xuất sang PDF hoặc gửi ảnh trực tiếp)`,
          );
        }
        const chars = Array.from(extracted);
        const truncated = chars.length > MAX_DOC_CHARS;
        const text = truncated ? chars.slice(0, MAX_DOC_CHARS).join('') : extracted;
        const id = randomUUID();
        const mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        this.put({
          id,
          userId,
          name,
          mimeType,
          size: buf.length,
          kind: 'text',
          text,
          extractedChars: text.length,
          truncated,
          expiresAt: now + ATTACHMENT_TTL_MS,
        });
        out.push({
          id,
          name,
          mimeType,
          size: buf.length,
          kind: 'text',
          extractedChars: text.length,
          truncated,
        });
        continue;
      }

      // 4. Nhóm Văn bản thuần (.md, .txt, .csv)
      if (
        TEXT_EXTS.has(ext) ||
        rawMime === 'text/plain' ||
        rawMime === 'text/markdown' ||
        rawMime === 'text/csv'
      ) {
        if (buf.length > MAX_DOC_BYTES) {
          throw new BadRequestException(`Tệp «${name}» vượt quá giới hạn 8 MB`);
        }
        const rawText = buf
          .toString('utf8')
          .replace(/^\uFEFF/, '')
          .replace(/\u0000/g, '')
          .replace(/\r\n?/g, '\n')
          .trim();
        if (!rawText) {
          throw new BadRequestException(`Tệp «${name}» đang rỗng`);
        }
        const chars = Array.from(rawText);
        const truncated = chars.length > MAX_DOC_CHARS;
        const text = truncated ? chars.slice(0, MAX_DOC_CHARS).join('') : rawText;
        const id = randomUUID();
        const mimeType = ext === '.csv' ? 'text/csv' : ext === '.md' ? 'text/markdown' : 'text/plain';
        this.put({
          id,
          userId,
          name,
          mimeType,
          size: buf.length,
          kind: 'text',
          text,
          extractedChars: text.length,
          truncated,
          expiresAt: now + ATTACHMENT_TTL_MS,
        });
        out.push({
          id,
          name,
          mimeType,
          size: buf.length,
          kind: 'text',
          extractedChars: text.length,
          truncated,
        });
        continue;
      }

      throw new BadRequestException(
        `Định dạng tệp «${name}» chưa hỗ trợ. Hãy chọn Ảnh (PNG, JPG, WEBP), PDF, Word (.docx) hoặc .md, .txt, .csv`,
      );
    }

    return { items: out };
  }

  /**
   * Lấy tệp đính kèm thuộc đúng `userId`; tự gia hạn TTL thêm 20 phút khi người dùng đang hỏi tiếp trên tệp đó.
   */
  resolveForUser(userId: string, ids: string[] | undefined): { found: StoredAiAttachment[]; missingIds: string[] } {
    if (!ids || ids.length === 0) return { found: [], missingIds: [] };
    const now = Date.now();
    this.sweepExpired(now);
    const found: StoredAiAttachment[] = [];
    const missingIds: string[] = [];
    for (const id of ids.slice(0, MAX_ATTACHMENTS_PER_MESSAGE)) {
      const item = this.store.get(id);
      if (!item || item.userId !== userId || item.expiresAt <= now) {
        missingIds.push(id);
      } else {
        item.expiresAt = now + ATTACHMENT_TTL_MS;
        found.push(item);
      }
    }
    return { found, missingIds };
  }
}
