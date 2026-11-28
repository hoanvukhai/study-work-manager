import AdmZip = require('adm-zip');
import { inflateRawSync } from 'zlib';

/** Tệp zip vượt giới hạn (quá nhiều mục, hoặc giải nén ra quá lớn). */
export class ZipTooLargeError extends Error {}
/** Tệp zip hỏng, mã hoá hoặc dùng kiểu nén không hỗ trợ. */
export class ZipUnreadableError extends Error {}

/**
 * Mở tệp zip trong bộ nhớ (chỉ đọc mục lục, chưa giải nén gì) và từ chối tệp có quá nhiều mục (QD-93, S-2).
 * Dùng cho `.docx` (thực chất là zip) và nhập ghi chú từ `.zip`.
 */
export function openZip(buffer: Buffer, maxEntries: number): AdmZip {
  let zip: AdmZip;
  try {
    zip = new AdmZip(buffer);
  } catch {
    throw new ZipUnreadableError('Không đọc được tệp zip');
  }
  if (zip.getEntries().length > maxEntries) throw new ZipTooLargeError('Tệp zip có quá nhiều mục');
  return zip;
}

/**
 * Giải nén MỘT mục với trần dung lượng thật, không tin kích thước khai báo trong tệp (chống «bom zip», QD-93, S-2):
 * một tệp vài MB có thể nở ra hàng GB và làm sập máy chủ nếu gọi `entry.getData()`.
 */
export function readEntryCapped(entry: AdmZip.IZipEntry, maxBytes: number): Buffer {
  if (maxBytes <= 0) throw new ZipTooLargeError('Giải nén vượt giới hạn');
  if ((entry.header.flags & 1) === 1) throw new ZipUnreadableError('Mục trong zip bị mã hoá');
  const data = entry.getCompressedData();
  if (entry.header.method === 0) {
    if (data.length > maxBytes) throw new ZipTooLargeError('Giải nén vượt giới hạn');
    return data;
  }
  if (entry.header.method === 8) {
    try {
      return inflateRawSync(data, { maxOutputLength: maxBytes });
    } catch (e) {
      if ((e as NodeJS.ErrnoException)?.code === 'ERR_BUFFER_TOO_LARGE') throw new ZipTooLargeError('Giải nén vượt giới hạn');
      throw new ZipUnreadableError('Mục trong zip bị hỏng');
    }
  }
  throw new ZipUnreadableError('Kiểu nén không hỗ trợ');
}
