/** Mục trong ghi chú chứa các dòng thẻ `Câu hỏi :: Trả lời`. */
const CARDS_HEADING = '## Ghi nhớ';

/**
 * Nối các dòng thẻ vào cuối mục «## Ghi nhớ» của ghi chú (tạo mục mới ở cuối nếu chưa có).
 * Nếu mục «## Ghi nhớ» không nằm cuối ghi chú thì chèn ngay trước tiêu đề kế tiếp.
 */
export function appendCardLines(description: string | null | undefined, lines: string[]): string {
  const add = lines.map((l) => l.trim()).filter(Boolean);
  const text = (description ?? '').replace(/\s+$/, '');
  if (add.length === 0) return text;
  const all = text.split('\n');
  const h = all.findIndex((l) => l.trim() === CARDS_HEADING);
  if (h === -1) return `${text}${text ? '\n\n' : ''}${CARDS_HEADING}\n${add.join('\n')}`;
  let end = all.length;
  for (let i = h + 1; i < all.length; i++) {
    if (/^#{1,2}\s/.test(all[i])) {
      end = i;
      break;
    }
  }
  // lùi qua các dòng trống cuối mục để thẻ mới nằm sát thẻ cũ
  let insertAt = end;
  while (insertAt > h + 1 && all[insertAt - 1].trim() === '') insertAt -= 1;
  const next = [...all.slice(0, insertAt), ...add, ...(end < all.length ? ['', ...all.slice(end)] : [])];
  return next.join('\n');
}

/** Một thẻ hợp lệ: cả hai mặt không rỗng, không chứa `::` hay xuống dòng. */
export function validCard(front: string, back: string): boolean {
  const ok = (s: string) => s.trim().length > 0 && !s.includes('::') && !/[\r\n]/.test(s);
  return ok(front) && ok(back);
}
