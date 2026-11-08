import { apiRequest } from './api';
import type { ObjectType, TaskStatus, Priority } from './objects-api';

export type ReflectionKind = 'APPEND_SOURCE' | 'APPEND_OTHER' | 'NEW_NOTE' | 'SKIPPED';
export type ReflectionSource = 'PROMPT' | 'QUEUE' | 'MANUAL' | 'REMINDER';
export type ReflectPref = 'AUTO' | 'ALWAYS' | 'NEVER';
export type ReflectionState = 'REFLECTED' | 'SKIPPED' | 'NOT_YET' | 'PENDING' | 'NOT_NEEDED';

export interface ReflectReason {
  code: 'ALWAYS' | 'LEARN_FOR' | 'SPAWNED' | 'LINKED' | 'SPACE' | 'BIG' | 'SUBTASKS' | 'FOCUS';
  text: string;
}

export type Suggestion =
  | { kind: 'APPEND_SOURCE'; noteId: string; noteTitle: string }
  | { kind: 'APPEND_OTHER'; noteId: string; noteTitle: string }
  | { kind: 'NEW_NOTE'; newNoteTitle: string };

/** Phần phản hồi của PATCH /objects/:id khi Việc vừa xong và đáng đúc kết. */
export interface ReflectionPrompt {
  prompt: true;
  reasons: ReflectReason[];
  suggestion: Suggestion;
}

export interface LoopObjectRef {
  id: string;
  type: ObjectType;
  title: string;
}

export interface SpawnedItem {
  relationId: string;
  label: string | null;
  object: LoopObjectRef & {
    status?: TaskStatus | null;
    dueDate?: string | null;
    startAt?: string | null;
    endAt?: string | null;
  };
}

export interface LoopExperience {
  state: ReflectionState;
  reflectPref: ReflectPref;
  eligibility: { eligible: boolean; reasons: ReflectReason[]; suppressedBy: 'DAILY' | 'CHILD' | 'CLASS' | null };
  suggestion: Suggestion;
  spawnedFrom: { relationId: string; label: string | null; object: LoopObjectRef }[];
  /** spec/10: việc mà mục cần học này phục vụ, và các mục cần học đang phục vụ việc này. */
  learnFor?: { id: string; title: string }[];
  learners?: { id: string; title: string; status: string | null }[];
  lessons: {
    reflectionId: string;
    kind: ReflectionKind;
    source: ReflectionSource;
    note: { id: string; title: string } | null;
    excerpt: string;
    createdAt: string;
  }[];
  skipped: boolean;
  undo: { reflectionId: string; until: string } | null;
  quickReview: { noteIds: string[]; dueCards: number; firstNoteTitle: string } | null;
}

export interface LoopKnowledge {
  applied: { done: number; total: number };
  spawned: SpawnedItem[];
  lessonCount: number;
  learnedFrom: { object: LoopObjectRef; lessons: number; lastAt: string }[];
}

export interface LoopObjectInfo {
  objectId: string;
  type: ObjectType;
  experience?: LoopExperience;
  knowledge?: LoopKnowledge;
}

export interface CreateReflectionPayload {
  objectId: string;
  kind: ReflectionKind;
  noteId?: string;
  newNoteTitle?: string;
  content?: string;
  includeObjectNotes?: boolean;
  source?: ReflectionSource;
}

export interface CreateReflectionResult {
  reflection: { id: string; objectId: string; noteId: string | null; kind: ReflectionKind; source: ReflectionSource; createdAt: string; undoUntil: string };
  note: { id: string; title: string; created: boolean } | null;
  cards: { created: number; updated: number; removed: number } | null;
  links: { created: number; removed: number } | null;
}

export interface UndoReflectionResult {
  undone: boolean;
  kind: ReflectionKind;
  textRemoved: boolean;
  noteTrashed: boolean;
  cards: { created: number; updated: number; removed: number };
}

export interface PendingItem {
  object: { id: string; type: ObjectType; title: string; doneAt: string | null; spaces: { id: string; name: string; icon: string }[] };
  reasons: ReflectReason[];
  suggestion: Suggestion;
}

export interface HistoryItem {
  id: string;
  kind: ReflectionKind;
  source: ReflectionSource;
  createdAt: string;
  object: LoopObjectRef;
  note: { id: string; title: string } | null;
  content: string | null;
}

export interface SpawnPayload {
  sourceId: string;
  type?: 'TASK' | 'EVENT';
  title?: string;
  excerpt?: string;
  dueDate?: string;
  startAt?: string;
  endAt?: string;
  priority?: Priority;
  estimatedMinutes?: number;
  reflectPref?: ReflectPref;
  spaceIds?: string[] | null;
}

export type LoopBadges = Record<string, { pending?: true; lessons?: number; applied?: { done: number; total: number } }>;

export const getLoopObject = (id: string) => apiRequest<LoopObjectInfo>(`/loop/objects/${id}`);

export const createReflection = (payload: CreateReflectionPayload) =>
  apiRequest<CreateReflectionResult>('/loop/reflections', { method: 'POST', body: JSON.stringify(payload) });

export const undoReflection = (id: string) =>
  apiRequest<UndoReflectionResult>(`/loop/reflections/${id}/undo`, { method: 'POST' });

export const getPendingReflections = (limit = 20, offset = 0, scope?: { spaceId?: string; courseId?: string }) =>
  apiRequest<{ total: number; items: PendingItem[] }>(
    `/loop/reflections/pending?limit=${limit}&offset=${offset}${scope?.spaceId ? `&spaceId=${scope.spaceId}` : ''}${scope?.courseId ? `&courseId=${scope.courseId}` : ''}`,
  );

export interface HistoryParams {
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
  includeSkipped?: boolean;
  spaceId?: string;
  courseId?: string;
  objectType?: 'TASK' | 'EVENT' | 'REFERENCE';
}

export const getReflectionHistory = (p: HistoryParams = {}) => {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const qs = q.toString();
  return apiRequest<{ total: number; items: HistoryItem[] }>(`/loop/reflections${qs ? `?${qs}` : ''}`);
};

export const spawnFromNote = (payload: SpawnPayload) =>
  apiRequest<{ id: string; title: string; type: ObjectType; spawnedFrom: { relationId: string | null; sourceId: string; label: string | null } }>(
    '/loop/spawn',
    { method: 'POST', body: JSON.stringify(payload) },
  );

export const getLoopBadges = (spaceId: string) => apiRequest<{ items: LoopBadges }>(`/loop/badges?spaceId=${spaceId}`);

// ---- A1: tạo việc hàng loạt ----
export interface SpawnBatchPayload {
  sourceId: string;
  items: { excerpt: string; title?: string }[];
  dueDate?: string;
  spaceIds?: string[] | null;
  chain?: boolean;
}
export const spawnBatch = (payload: SpawnBatchPayload) =>
  apiRequest<{ created: { id: string; title: string; relationId: string }[] }>('/loop/spawn/batch', { method: 'POST', body: JSON.stringify(payload) });

// ---- A2: Kho tri thức ----
export interface LibraryItem {
  id: string;
  type: ObjectType;
  title: string;
  excerpt: string;
  updatedAt: string;
  spaces: { id: string; name: string; icon: string }[];
  lessons: number;
  lastLessonAt: string | null;
  applied: { done: number; total: number };
  cards: { total: number; due: number };
}
export interface LibraryParams {
  spaceId?: string;
  courseId?: string;
  type?: 'NOTE' | 'REFERENCE';
  has?: 'lessons' | 'applied' | 'cards';
  sort?: 'updated' | 'lessons' | 'recentLesson' | 'title';
  search?: string;
  limit?: number;
  offset?: number;
}
export const getLibrary = (p: LibraryParams = {}) => {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  const qs = q.toString();
  return apiRequest<{ total: number; items: LibraryItem[] }>(`/loop/library${qs ? `?${qs}` : ''}`);
};

// ---- A3: tải nhật ký bài học (Markdown) ----
export async function downloadReflectionsMarkdown(from?: string, to?: string): Promise<void> {
  const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';
  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  const q = new URLSearchParams();
  if (from) q.set('from', from);
  if (to) q.set('to', to);
  const res = await fetch(`${base}/loop/reflections/export${q.toString() ? `?${q}` : ''}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Không tải được nhật ký bài học');
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'bai-hoc.md';
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---- spec/10: Cần học thêm ----
export interface NeedLearningPayload {
  sourceId: string;
  title: string;
  /** true = việc gốc chờ học xong. */
  wait?: boolean;
  courseId?: string;
}
export const needLearning = (payload: NeedLearningPayload) =>
  apiRequest<import('./objects-api').AppObject & { waiting: boolean }>('/loop/need-learning', { method: 'POST', body: JSON.stringify(payload) });

export type LearningItem = import('./objects-api').AppObject & { learnFor: { id: string; title: string; status: string | null }[] };
export const getLearning = (p: { spaceId?: string; courseId?: string; status?: 'open' | 'done' } = {}) => {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => v !== undefined && v !== '' && q.set(k, String(v)));
  return apiRequest<LearningItem[]>(`/loop/learning${q.toString() ? `?${q}` : ''}`);
};
