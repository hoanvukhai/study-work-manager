// Thứ tự thẻ trong cột Kanban bằng số thực — HÀM THUẦN (spec/06 A7).
// Thả thẻ giữa hai thẻ A và B thì lấy trung bình cộng; thả ở đầu/cuối thì trừ/cộng 1.

/** Hai thứ hạng sát nhau hơn mức này thì phải đánh số lại cả cột. */
export const RANK_EPSILON = 1e-9;

export interface RankResult {
  /** Thứ hạng mới cho thẻ vừa thả; null nếu cần đánh số lại cả cột trước rồi tính lại. */
  rank: number | null;
  needsRenumber: boolean;
}

/**
 * `before` = thứ hạng của thẻ nằm ngay TRÊN chỗ thả; `after` = thẻ nằm ngay DƯỚI.
 * `undefined`/không có thẻ ở phía đó thì truyền `null`; thẻ chưa có thứ hạng cũng là `null`
 * nhưng khi đó cần đánh số lại (`hasUnranked`).
 */
export function computeRank(before: number | null, after: number | null, hasUnrankedNeighbor = false): RankResult {
  if (hasUnrankedNeighbor) return { rank: null, needsRenumber: true };
  if (before === null && after === null) return { rank: 0, needsRenumber: false };
  if (before === null) return { rank: (after as number) - 1, needsRenumber: false };
  if (after === null) return { rank: before + 1, needsRenumber: false };
  if (Math.abs(after - before) < RANK_EPSILON) return { rank: null, needsRenumber: true };
  return { rank: (before + after) / 2, needsRenumber: false };
}

/** Đánh số lại 1..n theo thứ tự đã cho. */
export function renumber(ids: string[]): Map<string, number> {
  return new Map(ids.map((id, i) => [id, i + 1]));
}

/** So sánh để sắp cột: có thứ hạng trước (tăng dần), chưa có thì xuống cuối. */
export function compareRank(a: number | null, b: number | null): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}
