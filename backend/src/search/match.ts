/**
 * So khớp và trích đoạn tìm kiếm không dấu tiếng Việt trong bộ nhớ (QD-91, thay QD-34).
 * Không dùng extension unaccent hay regex trên chuỗi người dùng nhập để an toàn với ký tự đặc biệt.
 */

/** Bỏ dấu tiếng Việt, chuyển chữ thường (cùng quy tắc với library.service.ts). */
export const fold = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

/**
 * Bỏ dấu từng điểm mã (code point) và lưu bảng ánh xạ vị trí về chuỗi gốc (UTF-16 index)
 * để cắt đoạn trích quanh chỗ khớp đúng cả khi văn bản chứa dấu tổ hợp (NFD) hoặc emoji.
 */
export function foldWithMap(text: string): { folded: string; toOrig: number[] } {
  let folded = '';
  const toOrig: number[] = [];
  let offset = 0;
  for (const ch of text) {
    const f = fold(ch);
    for (let i = 0; i < f.length; i++) {
      folded += f[i];
      toOrig.push(offset);
    }
    offset += ch.length;
  }
  return { folded, toOrig };
}

/** Mở rộng biên cắt nếu chạm vào dấu tổ hợp (combining mark) hoặc nửa sau surrogate pair. */
function snapStart(s: string, idx: number): number {
  let i = idx;
  while (i > 0 && /[\u0300-\u036f\udc00-\udfff]/.test(s[i])) i--;
  return i;
}

function snapEnd(s: string, idx: number): number {
  let i = idx;
  while (i < s.length && /[\u0300-\u036f\udc00-\udfff]/.test(s[i])) i++;
  return i;
}

/** Cắt đoạn trích khoảng `radius` ký tự mỗi bên quanh lần khớp đầu tiên trong `plainText`. */
export function buildSnippet(plainText: string, needle: string, radius = 60): string | undefined {
  if (!plainText || !needle) return undefined;
  const { folded, toOrig } = foldWithMap(plainText);
  const hit = folded.indexOf(needle);
  if (hit === -1) return undefined;

  const origStart = toOrig[hit];
  const hitEnd = hit + needle.length;
  const origEnd = hitEnd < toOrig.length ? toOrig[hitEnd] : plainText.length;

  const start = snapStart(plainText, Math.max(0, origStart - radius));
  const end = snapEnd(plainText, Math.min(plainText.length, origEnd + radius));

  const core = plainText.slice(start, end).trim();
  return `${start > 0 ? '…' : ''}${core}${end < plainText.length ? '…' : ''}`;
}

/**
 * Chấm điểm: tên bắt đầu bằng từ khoá (4) > một từ trong tên bắt đầu bằng từ khoá (3) >
 * tên chứa từ khoá (2) > nội dung chứa từ khoá (1).
 */
export function scoreText(title: string, bodyPlain: string, rawQuery: string): { score: number; snippet?: string } | null {
  const needle = fold(rawQuery.trim());
  if (!needle) return null;

  const fTitle = fold(title);
  let score = 0;
  if (fTitle.startsWith(needle)) {
    score = 4;
  } else {
    let from = 1;
    let foundWord = false;
    while (from <= fTitle.length - needle.length) {
      const pos = fTitle.indexOf(needle, from);
      if (pos === -1) break;
      if (!/[\p{L}\p{N}]/u.test(fTitle[pos - 1])) {
        foundWord = true;
        break;
      }
      from = pos + 1;
    }
    if (foundWord) score = 3;
    else if (fTitle.includes(needle)) score = 2;
  }

  const snippet = bodyPlain ? buildSnippet(bodyPlain, needle, 60) : undefined;
  if (score > 0) return snippet ? { score, snippet } : { score };
  if (snippet !== undefined) return { score: 1, snippet };
  return null;
}
