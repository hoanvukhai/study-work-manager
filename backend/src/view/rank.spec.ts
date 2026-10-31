import { compareRank, computeRank, renumber } from './rank';

describe('Kanban — thứ tự thẻ bằng số thực', () => {
  it('U-KB-01 cột rỗng → 0', () => {
    expect(computeRank(null, null)).toEqual({ rank: 0, needsRenumber: false });
  });
  it('U-KB-02 thả giữa hai thẻ → trung bình cộng', () => {
    expect(computeRank(1, 2)).toEqual({ rank: 1.5, needsRenumber: false });
    expect(computeRank(-3, 5)).toEqual({ rank: 1, needsRenumber: false });
  });
  it('U-KB-03 thả lên đầu → trừ 1, xuống cuối → cộng 1', () => {
    expect(computeRank(null, 4)).toEqual({ rank: 3, needsRenumber: false });
    expect(computeRank(7, null)).toEqual({ rank: 8, needsRenumber: false });
  });
  it('U-KB-04 thẻ lân cận chưa có thứ hạng, hoặc hai thứ hạng sát nhau → phải đánh số lại', () => {
    expect(computeRank(1, null, true)).toEqual({ rank: null, needsRenumber: true });
    expect(computeRank(1, 1 + 1e-12)).toEqual({ rank: null, needsRenumber: true });
    expect(computeRank(2, 2)).toEqual({ rank: null, needsRenumber: true });
  });
  it('renumber đánh số 1..n theo thứ tự đã cho', () => {
    expect([...renumber(['a', 'b', 'c'])]).toEqual([['a', 1], ['b', 2], ['c', 3]]);
  });
  it('compareRank: có thứ hạng trước, chưa có thì xuống cuối', () => {
    const sorted = [null, 3, 1, null, 2].sort(compareRank);
    expect(sorted).toEqual([1, 2, 3, null, null]);
  });
});
