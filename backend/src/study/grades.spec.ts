import { computeGrade, neededForTarget, semesterAverage } from './grades';

const items = (score3: number | null) => [
  { weight: 10, score: 9, maxScore: 10 },
  { weight: 30, score: 7.5, maxScore: 10 },
  { weight: 60, score: score3, maxScore: 10 },
];

describe('computeGrade', () => {
  it('U-GR-01 trung bình có trọng số trên phần đã có điểm', () => {
    const g = computeGrade(items(null));
    expect(g.value).toBe(7.88); // (9×10 + 7,5×30) / 40
    expect(g.complete).toBe(false);
    expect(g.weightDone).toBe(40);
    expect(g.weightAll).toBe(100);
  });

  it('U-GR-02 đủ điểm và tổng trọng số 100 thì complete', () => {
    const g = computeGrade(items(8));
    expect(g.value).toBe(7.95); // 9×0,1 + 7,5×0,3 + 8×0,6
    expect(g.complete).toBe(true);
  });

  it('U-GR-03 thang điểm khác 10 được quy về thang 10', () => {
    const g = computeGrade([{ weight: 100, score: 45, maxScore: 50 }]);
    expect(g.value).toBe(9);
  });

  it('U-GR-04 chưa có điểm nào thì value null', () => {
    expect(computeGrade([{ weight: 100, score: null, maxScore: 10 }]).value).toBeNull();
    expect(computeGrade([]).value).toBeNull();
  });

  it('U-GR-05 tổng trọng số khác 100 thì chưa complete', () => {
    const g = computeGrade([{ weight: 50, score: 8, maxScore: 10 }]);
    expect(g.complete).toBe(false);
  });
});

describe('neededForTarget', () => {
  it('U-GR-06 ví dụ trong spec: cần 8,1 điểm cuối kỳ để đạt 8,0', () => {
    expect(neededForTarget(items(null), 8)).toEqual({ status: 'POSSIBLE', needed: 8.1 });
  });

  it('U-GR-07 đã đạt mục tiêu dù điểm phần còn lại bằng 0', () => {
    const r = neededForTarget([{ weight: 90, score: 10, maxScore: 10 }, { weight: 10, score: null, maxScore: 10 }], 8);
    expect(r.status).toBe('REACHED');
  });

  it('U-GR-08 không thể đạt khi cần quá 10', () => {
    const r = neededForTarget([{ weight: 70, score: 3, maxScore: 10 }, { weight: 30, score: null, maxScore: 10 }], 9);
    expect(r.status).toBe('IMPOSSIBLE');
  });

  it('U-GR-09 không có mục tiêu', () => {
    expect(neededForTarget(items(null), null).status).toBe('NO_TARGET');
  });

  it('U-GR-10 hết thành phần chưa chấm: so điểm thật với mục tiêu', () => {
    expect(neededForTarget(items(8), 7.9).status).toBe('REACHED');
    expect(neededForTarget(items(8), 8.5).status).toBe('IMPOSSIBLE');
  });
});

describe('semesterAverage', () => {
  it('U-GR-11 trung bình theo tín chỉ, bỏ môn chưa đủ điểm hoặc thiếu tín chỉ', () => {
    const avg = semesterAverage([
      { credits: 3, value: 8, complete: true },
      { credits: 2, value: 6.5, complete: true },
      { credits: 4, value: 9, complete: false },
      { credits: null, value: 10, complete: true },
    ]);
    expect(avg).toBe(7.4); // (8×3 + 6,5×2) / 5
  });

  it('U-GR-12 không có môn hợp lệ thì null', () => {
    expect(semesterAverage([{ credits: 3, value: 8, complete: false }])).toBeNull();
  });
});
