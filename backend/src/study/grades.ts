// Tính điểm môn học — HÀM THUẦN (spec/10 §9.1). Điểm tổng kết không lưu, luôn tính ra từ các thành phần.

export interface GradeInput {
  weight: number;
  score: number | null;
  maxScore: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const to10 = (i: GradeInput) => ((i.score as number) / i.maxScore) * 10;

/** Quy về thang 10. `value` là trung bình có trọng số trên các thành phần đã có điểm. */
export function computeGrade(items: GradeInput[]): {
  value: number | null;
  complete: boolean;
  weightDone: number;
  weightAll: number;
} {
  const weightAll = items.reduce((s, i) => s + i.weight, 0);
  const scored = items.filter((i) => i.score !== null);
  const weightDone = scored.reduce((s, i) => s + i.weight, 0);
  const value = weightDone > 0 ? round2(scored.reduce((s, i) => s + to10(i) * i.weight, 0) / weightDone) : null;
  const complete = items.length > 0 && scored.length === items.length && Math.abs(weightAll - 100) < 0.001;
  return { value, complete, weightDone: round2(weightDone), weightAll: round2(weightAll) };
}

export type NeededStatus = 'NO_TARGET' | 'REACHED' | 'POSSIBLE' | 'IMPOSSIBLE';

/** Cần bao nhiêu điểm (thang 10) ở các phần chưa có điểm để đạt mục tiêu; làm tròn lên 0,1. */
export function neededForTarget(items: GradeInput[], target: number | null): { status: NeededStatus; needed?: number } {
  if (target === null || target === undefined || items.length === 0) return { status: 'NO_TARGET' };
  const { value, weightAll, weightDone } = computeGrade(items);
  const remaining = weightAll - weightDone;
  if (remaining <= 0.0001) return { status: value !== null && value >= target ? 'REACHED' : 'IMPOSSIBLE' };
  const earned = items.filter((i) => i.score !== null).reduce((s, i) => s + to10(i) * i.weight, 0);
  const needed = (target * weightAll - earned) / remaining;
  if (needed <= 0) return { status: 'REACHED' };
  if (needed > 10) return { status: 'IMPOSSIBLE' };
  return { status: 'POSSIBLE', needed: Math.ceil(needed * 10 - 1e-9) / 10 };
}

/** Trung bình học kỳ theo tín chỉ; chỉ tính môn đã đủ điểm và có tín chỉ. */
export function semesterAverage(courses: { credits: number | null; value: number | null; complete: boolean }[]): number | null {
  const ok = courses.filter((c) => c.complete && c.value !== null && (c.credits ?? 0) > 0);
  const credits = ok.reduce((s, c) => s + (c.credits as number), 0);
  if (credits === 0) return null;
  return round2(ok.reduce((s, c) => s + (c.value as number) * (c.credits as number), 0) / credits);
}
