/** Phần thuần của «Tạo bản sao» (QD-47), tách ra để kiểm thử. */

export const COPY_SUFFIX = ' (bản sao)';

/** Chép trong cùng Không gian thì thêm «(bản sao)» cho khỏi lẫn; sang Không gian khác thì giữ nguyên tên. */
export function copyTitle(title: string, sameSpace: boolean): string {
  if (!sameSpace) return title;
  return `${title.slice(0, 255 - COPY_SUFFIX.length)}${COPY_SUFFIX}`;
}

const DONE_STEP = /^(\s*(?:[-*+]|\d+[.)])\s+)\[(?:x|X)\](\s+\S)/;
const FENCE = /^\s*(```|~~~)/;

/** Bỏ hết tick của «Các bước» (dòng `- [x] …`) để bản sao làm lại từ đầu; phần trong khối mã giữ nguyên. */
export function uncheckSteps(text: string | null): string | null {
  if (!text) return text;
  let inFence = false;
  return text
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) {
        inFence = !inFence;
        return line;
      }
      return inFence ? line : line.replace(DONE_STEP, '$1[ ]$2');
    })
    .join('\n');
}
