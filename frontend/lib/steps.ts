/**
 * «Các bước» của một việc (QD-46): mỗi dòng `- [ ] …` (hoặc `- [x] …`) trong mô tả là một bước.
 * Thay cho việc con: bước nhỏ chỉ cần tick, không có hạn hay trạng thái riêng, nên lưu ngay trong mô tả.
 * Cú pháp danh sách việc của Markdown (GitHub, Obsidian…), nên ở khung xem hiện thành ô tick.
 */
const STEP = /^(\s*(?:[-*+]|\d+[.)])\s+)\[( |x|X)\](\s+)(\S.*)$/;
const FENCE = /^\s*(```|~~~)/;

export interface Step {
  /** Dòng thứ mấy trong mô tả (đếm từ 0). */
  line: number;
  done: boolean;
  text: string;
}

/** Các bước trong mô tả, bỏ qua phần nằm trong khối mã ```. */
export function parseSteps(text: string | null | undefined): Step[] {
  if (!text) return [];
  const out: Step[] = [];
  let inFence = false;
  text.split('\n').forEach((raw, line) => {
    if (FENCE.test(raw)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    const m = STEP.exec(raw.replace(/\r$/, ''));
    if (m) out.push({ line, done: m[2] !== ' ', text: m[4].trim() });
  });
  return out;
}

export function countSteps(text: string | null | undefined): { done: number; total: number } {
  const steps = parseSteps(text);
  return { done: steps.filter((s) => s.done).length, total: steps.length };
}

/** Tick / bỏ tick bước ở dòng `line` (đếm từ 0). Dòng không phải bước thì giữ nguyên. */
export function toggleStepAt(text: string, line: number): string {
  const lines = text.split('\n');
  const cur = lines[line];
  if (cur === undefined) return text;
  const m = STEP.exec(cur.replace(/\r$/, ''));
  if (!m) return text;
  lines[line] = cur.replace(/\[( |x|X)\]/, m[2] === ' ' ? '[x]' : '[ ]');
  return lines.join('\n');
}

/** Thêm một bước chưa xong vào cuối mô tả (cách một dòng trống nếu dòng cuối là chữ thường). */
export function addStep(text: string, step: string): string {
  const s = step.replace(/\s+/g, ' ').trim();
  if (!s) return text;
  const body = text.replace(/\s+$/, '');
  if (!body) return `- [ ] ${s}`;
  const last = body.split('\n').pop() ?? '';
  return `${body}${STEP.test(last) ? '\n' : '\n\n'}- [ ] ${s}`;
}

/** Bỏ hết tick (dùng khi tạo bản sao để làm lại từ đầu). */
export function uncheckAllSteps(text: string | null | undefined): string | null {
  if (!text) return text ?? null;
  const steps = new Set(parseSteps(text).filter((s) => s.done).map((s) => s.line));
  if (steps.size === 0) return text;
  return text
    .split('\n')
    .map((l, i) => (steps.has(i) ? l.replace(/\[(x|X)\]/, '[ ]') : l))
    .join('\n');
}

/** Mô tả không kèm các dòng bước (cho đoạn trích ngắn trên thẻ ở Bảng). */
export function withoutSteps(text: string | null | undefined): string {
  if (!text) return '';
  const lines = new Set(parseSteps(text).map((s) => s.line));
  return text
    .split('\n')
    .filter((_, i) => !lines.has(i))
    .join('\n')
    .trim();
}

export interface StepItem {
  text: string;
  done: boolean;
}

/**
 * Ghép lại mô tả từ phần chữ và danh sách bước (khung chi tiết tách hai phần trên giao diện nhưng vẫn lưu chung
 * trong mô tả, dòng `- [ ] …` ở cuối). Bước rỗng bị bỏ.
 */
export function joinDescription(prose: string, steps: StepItem[]): string {
  const p = prose.replace(/\s+$/, '');
  const lines = steps
    .map((s) => ({ ...s, text: s.text.replace(/\s+/g, ' ').trim() }))
    .filter((s) => s.text)
    .map((s) => `- [${s.done ? 'x' : ' '}] ${s.text}`);
  if (lines.length === 0) return p;
  return p ? `${p}\n\n${lines.join('\n')}` : lines.join('\n');
}
