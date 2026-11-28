/**
 * «Các bước» của một việc (QD-46, QD-76): danh sách [{ text, done }] lưu ở cột `steps` của việc.
 * Thay cho việc con: bước nhỏ chỉ cần tick, không có hạn hay trạng thái riêng. Không còn lẫn trong mô tả.
 */
export interface StepItem {
  text: string;
  done: boolean;
}

/** Số bước tối đa một việc và độ dài tên bước (khớp máy chủ). */
export const MAX_STEPS = 100;
export const STEP_TEXT_MAX = 300;

/** Đếm bước đã xong / tổng số. */
export function countSteps(steps: StepItem[] | null | undefined): { done: number; total: number } {
  const list = steps ?? [];
  return { done: list.filter((s) => s.done).length, total: list.length };
}

import { fold } from './text';

/** Chữ của mọi bước nối lại theo dòng (để không dính chữ cuối bước trên với chữ đầu bước dưới). */
export function stepsText(steps: StepItem[] | null | undefined): string {
  return (steps ?? []).map((s) => s.text).join('\n');
}

/** Kiểm tra xem có bước con nào khớp từ khoá đã chuẩn hoá (`fold`) hay không. */
export function hasStepMatch(steps: StepItem[] | null | undefined, foldedNeedle: string): boolean {
  if (!foldedNeedle || !steps?.length) return false;
  return steps.some((s) => fold(s.text).includes(foldedNeedle));
}
