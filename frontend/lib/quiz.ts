import { fold } from './text';

export type QuizType = 'mcq' | 'tf' | 'type';
export type AskSide = 'front' | 'back';

export interface QuizCard {
  id: string;
  front: string;
  back: string;
}

export interface QuizOptions {
  types: QuizType[];
  askSide: AskSide;
  count: number | 'all';
}

export interface QuizQuestion {
  cardId: string;
  type: QuizType;
  prompt: string;
  answer: string;
  choices?: string[];
  shownAnswer?: string;
  isTrue?: boolean;
}

/** Chuẩn hoá đáp án khi chấm gõ tay và loại nhiễu trùng nhau (HC-2, QD-88). */
export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/[.,;:!?…]+$/, '')
    .trim();
}

export function gradeTyped(input: string, answer: string): 'right' | 'near' | 'wrong' {
  const a = normalizeAnswer(input);
  const b = normalizeAnswer(answer);
  if (!a || !b) return 'wrong';
  if (a === b) return 'right';
  if (fold(a) === fold(b)) return 'near';
  return 'wrong';
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueAnswers(cards: QuizCard[], askSide: AskSide): Array<{ norm: string; text: string }> {
  const map = new Map<string, string>();
  for (const c of cards) {
    const front = c.front.trim();
    const back = c.back.trim();
    if (!front || !back) continue;
    const raw = askSide === 'front' ? back : front;
    const norm = normalizeAnswer(raw);
    if (norm && !map.has(norm)) map.set(norm, raw);
  }
  return Array.from(map.entries()).map(([norm, text]) => ({ norm, text }));
}

export function uniqueAnswerCount(cards: QuizCard[], askSide: AskSide): number {
  return uniqueAnswers(cards, askSide).length;
}

/**
 * Sinh đề kiểm tra từ danh sách thẻ mà không chạm lịch ôn SM-2 (QD-88).
 * Tự lùi sang kiểu khả thi nếu thẻ không đủ đáp án nhiễu (trắc nghiệm) hoặc đáp án quá 200 ký tự (gõ tay).
 */
export function buildQuiz(cards: QuizCard[], opts: QuizOptions, rng: () => number = Math.random): QuizQuestion[] {
  const valid = cards.filter((c) => c.front.trim().length > 0 && c.back.trim().length > 0);
  if (valid.length === 0 || opts.types.length === 0) return [];

  const pool = uniqueAnswers(valid, opts.askSide);
  const chosen = shuffle(valid, rng).slice(0, opts.count === 'all' ? valid.length : Math.max(1, opts.count));

  return chosen.map((card, i) => {
    const prompt = (opts.askSide === 'front' ? card.front : card.back).trim();
    const answer = (opts.askSide === 'front' ? card.back : card.front).trim();
    const normAns = normalizeAnswer(answer);
    const distractors = pool.filter((p) => p.norm !== normAns).map((p) => p.text);

    const canUse = (t: QuizType) => {
      if (t === 'mcq') return distractors.length >= 3;
      if (t === 'type') return answer.length <= 200;
      return true;
    };

    let kind: QuizType = 'tf';
    for (let k = 0; k < opts.types.length; k++) {
      const candidate = opts.types[(i + k) % opts.types.length];
      if (canUse(candidate)) {
        kind = candidate;
        break;
      }
    }

    if (kind === 'mcq') {
      const picks = shuffle(distractors, rng).slice(0, 3);
      return { cardId: card.id, type: 'mcq', prompt, answer, choices: shuffle([answer, ...picks], rng) };
    }
    if (kind === 'tf') {
      const isTrue = distractors.length === 0 || rng() < 0.5;
      const shownAnswer = isTrue ? answer : distractors[Math.floor(rng() * distractors.length)];
      return { cardId: card.id, type: 'tf', prompt, answer, shownAnswer, isTrue };
    }
    return { cardId: card.id, type: 'type', prompt, answer };
  });
}
