import { apiRequest } from './api';

export type Grade = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';

/** Một bộ thẻ trong danh sách (QD-66): số thẻ, đến hạn (thẻ đã học), mới (chưa ôn lần nào), đã thuộc (khoảng ôn ≥ 21 ngày). */
export interface DeckSummary {
  id: string;
  title: string;
  updatedAt: string;
  total: number;
  due: number;
  newCount: number;
  learned: number;
}

export interface DeckCard {
  id: string;
  front: string;
  back: string;
  /** Ghi chú nguồn (không bắt buộc); null nếu không có hoặc ghi chú đang ở Thùng rác. */
  noteId: string | null;
  noteTitle: string | null;
  dueAt: string;
  intervalDays: number;
  isNew: boolean;
  learned: boolean;
}

export interface DeckDetail {
  id: string;
  title: string;
  lifecycle: string;
  spaceId: string | null;
  total: number;
  newCount: number;
  due: number;
  learned: number;
  cards: DeckCard[];
}

export interface DueCard extends DeckCard {
  deckId: string;
  deckTitle: string;
  contextReason: string | null;
  /** Số phút tới lần ôn kế tiếp ứng với từng mức chấm. */
  previewMinutes: Record<Grade, number>;
}

export interface DueResponse {
  dueCount: number;
  /** Số thẻ mới đưa vào hôm nay trong danh sách này, và giới hạn mỗi ngày. */
  newToday: number;
  newLimit: number;
  totalCards: number;
  cards: DueCard[];
}

export interface StudyStats {
  dueNow: number;
  newToday: number;
  totalCards: number;
  reviewedToday: number;
  minutesToday: number;
  minutesWeek: number;
  streakDays: number;
  last7Days: { date: string; reviews: number; minutes: number }[];
}

export interface StudyScope {
  spaceId?: string;
  /** Chỉ ôn một bộ thẻ. */
  deckId?: string;
}
const scopeQs = (s?: StudyScope) => `${s?.spaceId ? `&spaceId=${s.spaceId}` : ''}${s?.deckId ? `&deckId=${s.deckId}` : ''}`;

export const getDecks = (spaceId?: string) => apiRequest<DeckSummary[]>(`/study/decks${spaceId ? `?spaceId=${spaceId}` : ''}`);
export const getDeck = (id: string) => apiRequest<DeckDetail>(`/study/decks/${id}`);
export const addCards = (deckId: string, cards: { front: string; back: string; noteId?: string }[]) =>
  apiRequest<{ created: number; cards: DeckCard[] }>(`/study/decks/${deckId}/cards`, { method: 'POST', body: JSON.stringify({ cards }) });
export const updateCard = (id: string, patch: { front?: string; back?: string }) =>
  apiRequest<DeckCard>(`/study/cards/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
export const deleteCard = (id: string) => apiRequest<{ id: string }>(`/study/cards/${id}`, { method: 'DELETE' });
export const restoreCard = (id: string) => apiRequest<DeckCard>(`/study/cards/${id}/restore`, { method: 'POST' });

export const getDueCards = (limit = 20, scope?: StudyScope) => apiRequest<DueResponse>(`/study/due?limit=${limit}${scopeQs(scope)}`);
export const getStudyStats = (scope?: StudyScope) => apiRequest<StudyStats>(`/study/stats?${scopeQs({ spaceId: scope?.spaceId }).slice(1)}`);
export interface DueBySpace {
  spaceId: string;
  name: string;
  icon: string;
  dueNow: number;
}
/** Số thẻ cần ôn hôm nay theo từng Không gian đang bật Học tập. */
export const getDueBySpace = () => apiRequest<DueBySpace[]>('/study/due-by-space');
export const reviewCard = (id: string, grade: Grade) =>
  apiRequest<{ id: string; intervalDays: number; dueAt: string }>(`/study/cards/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ grade }),
  });
/** Thời gian tập trung của một mục (24/11). */
export interface FocusOf {
  minutes: number;
  sessions: number;
  lastAt: string | null;
}
export const getFocusOf = (objectId: string) => apiRequest<FocusOf>(`/study/objects/${objectId}/focus`);
export const createStudySession = (minutes: number, objectId?: string, spaceId?: string) =>
  apiRequest<{ id: string; minutes: number }>('/study/sessions', {
    method: 'POST',
    body: JSON.stringify({ minutes, ...(objectId ? { objectId } : {}), ...(spaceId ? { spaceId } : {}) }),
  });

/** Phiên tập trung trong danh sách «Phiên hôm nay» (TG-4, QD-86). */
export interface FocusSessionItem {
  id: string;
  minutes: number;
  createdAt: string;
  object: { id: string; type: string; title: string } | null;
}

export function getSessions(scope?: { spaceId?: string; from?: string; to?: string }) {
  const sp = new URLSearchParams();
  if (scope?.spaceId) sp.set('spaceId', scope.spaceId);
  if (scope?.from) sp.set('from', scope.from);
  if (scope?.to) sp.set('to', scope.to);
  const q = sp.toString();
  return apiRequest<FocusSessionItem[]>(`/study/sessions${q ? `?${q}` : ''}`);
}

/**
 * Dán nhiều dòng thành thẻ (QD-66): mỗi dòng một thẻ, hai mặt cách nhau bằng Tab (dán từ Excel, Google Sheets,
 * Quizlet) hoặc « - ». Dòng trống bỏ qua; dòng không có dấu cách hai mặt thì báo bỏ qua.
 */
export function parseCardLines(text: string): { cards: { front: string; back: string }[]; skipped: number } {
  const cards: { front: string; back: string }[] = [];
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let i = raw.indexOf('\t');
    let len = 1;
    if (i < 0) {
      i = raw.indexOf(' - ');
      len = 3;
    }
    const front = i >= 0 ? raw.slice(0, i).trim() : '';
    const back = i >= 0 ? raw.slice(i + len).trim() : '';
    if (!front || !back) {
      skipped += 1;
      continue;
    }
    cards.push({ front, back });
  }
  return { cards, skipped };
}
