import type { AppObject } from './objects-api';

export type MilestoneProgress = { done: number; total: number };

/** Tiến độ mốc = việc đã xong trên số việc trong mốc, không tính việc đã huỷ (spec/10 §9.4, TQ-2). */
export function progressOf(kids: AppObject[]): MilestoneProgress {
  const live = kids.filter((k) => k.status !== 'CANCELLED');
  return { done: live.filter((k) => k.status === 'DONE').length, total: live.length };
}
