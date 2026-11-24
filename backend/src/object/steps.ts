import { Prisma } from '@prisma/client';

/** «Các bước» của một Việc (QD-76): cột `objects.steps`, một danh sách [{ text, done }] theo thứ tự. */
export interface StepItem {
  text: string;
  done: boolean;
}

export const MAX_STEPS = 100;
export const STEP_TEXT_MAX = 300;

const clean = (v: string) => v.replace(/\s+/g, ' ').trim();

/** Chuẩn hoá danh sách bước người dùng gửi: gộp khoảng trắng, bỏ bước rỗng, cắt độ dài, tối đa MAX_STEPS bước. */
export function cleanSteps(input: ReadonlyArray<{ text: string; done: boolean }> | null | undefined): StepItem[] {
  const out: StepItem[] = [];
  for (const s of input ?? []) {
    const text = clean(String(s?.text ?? '')).slice(0, STEP_TEXT_MAX).trim();
    if (text) out.push({ text, done: s.done === true });
    if (out.length >= MAX_STEPS) break;
  }
  return out;
}

/** Đọc cột `steps` (JSON) từ CSDL; dữ liệu lạ thì bỏ qua từng phần tử chứ không lỗi. */
export function readSteps(value: Prisma.JsonValue | null | undefined): StepItem[] {
  if (!Array.isArray(value)) return [];
  const out: StepItem[] = [];
  for (const v of value) {
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof (v as Prisma.JsonObject).text === 'string') {
      out.push({ text: (v as Prisma.JsonObject).text as string, done: (v as Prisma.JsonObject).done === true });
    }
  }
  return out;
}

/** Bỏ hết tick (bản sao, lần lặp kế tiếp làm lại từ đầu). */
export function uncheckAll(value: Prisma.JsonValue | ReadonlyArray<StepItem> | null | undefined): StepItem[] {
  return readSteps(value as Prisma.JsonValue).map((s) => ({ text: s.text, done: false }));
}

export const asJson = (steps: StepItem[]) => steps as unknown as Prisma.InputJsonValue;
