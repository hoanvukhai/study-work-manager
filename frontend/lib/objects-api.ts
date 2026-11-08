import { apiRequest } from './api';
import type { ReflectionPrompt, ReflectPref } from './loop-api';

export type ObjectType = 'TASK' | 'NOTE' | 'EVENT' | 'REFERENCE';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ObjectLifecycle = 'ACTIVE' | 'ARCHIVED' | 'TRASH';
/** spec/10: phân loại thêm — LEARNING, MILESTONE là Việc; CLASS, EXAM là Sự kiện. */
export type ObjectKind = 'LEARNING' | 'CLASS' | 'EXAM' | 'MILESTONE';

export interface SpaceBadge {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface SpaceObjectRelation {
  id: string;
  spaceId: string;
  objectId: string;
  position?: number;
  isPinned?: boolean;
  space: SpaceBadge;
}

export interface AppObject {
  id: string;
  userId: string;
  type: ObjectType;
  title: string;
  description: string | null;
  status: TaskStatus | null;
  priority: Priority | null;
  lifecycle: ObjectLifecycle;
  dueDate: string | null;
  startAt: string | null;
  endAt: string | null;
  url: string | null;
  estimatedMinutes?: number | null;
  recurrence?: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; interval: number; until?: string | null } | null;
  /** Chỉ có trong phản hồi khi sửa: Task lặp lại vừa xong → id lần kế tiếp. */
  nextOccurrenceId?: string;
  /** Nhắc đúc kết khi xong (chỉ Việc / Sự kiện). */
  reflectPref?: ReflectPref;
  /** Thứ tự trong cột Kanban (null = chưa được kéo thả). */
  boardRank?: number | null;
  /** Chỉ có trong phản hồi khi sửa: Việc vừa xong và đáng đúc kết → khung hỏi "Bạn rút ra gì?". */
  reflection?: ReflectionPrompt;
  /** Chỉ có trong phản hồi khi đổi loại: số liên kết vòng Tri–Hành bị gỡ vì không còn hợp lệ. */
  removedLoopLinks?: number;
  /** Chỉ có trong phản hồi khi sửa: các việc phía sau có thể bị trễ do dời hạn. */
  planningWarnings?: { id: string; title: string; dueDate: string | null }[];
  kind?: ObjectKind | null;
  courseId?: string | null;
  seriesId?: string | null;
  course?: { id: string; name: string } | null;
  metadata: any;
  archivedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  spaceObjects?: SpaceObjectRelation[];
  /** C1: người được giao và chủ mục; chỉ có khi lấy chi tiết / danh sách. */
  assigneeId?: string | null;
  assignee?: { id: string; fullName: string } | null;
  user?: { id: string; fullName: string };
  /** C1: chỉ có ở GET /objects/:id — quyền của người đang xem. */
  isOwner?: boolean;
  canEdit?: boolean;
}

export interface CreateObjectPayload {
  type: ObjectType;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  dueDate?: string;
  startAt?: string;
  endAt?: string;
  url?: string;
  spaceId?: string;
  courseId?: string;
  kind?: ObjectKind;
  estimatedMinutes?: number;
  reflectPref?: ReflectPref;
  metadata?: any;
}

export interface UpdateObjectPayload {
  title?: string;
  description?: string | null;
  status?: TaskStatus | null;
  priority?: Priority | null;
  dueDate?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  url?: string | null;
  estimatedMinutes?: number | null;
  reflectPref?: ReflectPref;
  recurrence?: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; interval: number; until?: string | null } | null;
  metadata?: any;
  /** C1: người được giao (null = bỏ giao). */
  assigneeId?: string | null;
  kind?: ObjectKind | null;
  courseId?: string | null;
}

export interface QueryObjectsParams {
  spaceId?: string;
  type?: ObjectType;
  status?: TaskStatus;
  priority?: Priority;
  lifecycle?: ObjectLifecycle;
  search?: string;
  unassigned?: boolean;
  /** C1: chỉ các việc được giao cho tôi. */
  assignedToMe?: boolean;
  courseId?: string;
  kind?: ObjectKind;
  /** Bỏ Mốc và buổi học (danh sách Việc, Ghi chú thông thường). */
  plain?: boolean;
  /** Chỉ những mục tạo từ ghi chú (cách xem "Từ việc học"). */
  spawned?: boolean;
}

export async function getObjects(params?: QueryObjectsParams): Promise<AppObject[]> {
  const query = new URLSearchParams();
  if (params?.spaceId) query.set('spaceId', params.spaceId);
  if (params?.type) query.set('type', params.type);
  if (params?.status) query.set('status', params.status);
  if (params?.priority) query.set('priority', params.priority);
  if (params?.lifecycle) query.set('lifecycle', params.lifecycle);
  if (params?.search) query.set('search', params.search);
  if (params?.unassigned) query.set('unassigned', 'true');
  if (params?.assignedToMe) query.set('assignedToMe', 'true');
  if (params?.courseId) query.set('courseId', params.courseId);
  if (params?.kind) query.set('kind', params.kind);
  if (params?.plain) query.set('plain', 'true');
  if (params?.spawned) query.set('spawned', 'true');

  const qs = query.toString();
  return apiRequest<AppObject[]>(`/objects${qs ? `?${qs}` : ''}`);
}

export async function getObject(id: string): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${id}`);
}

export async function createObject(payload: CreateObjectPayload): Promise<AppObject> {
  return apiRequest<AppObject>('/objects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateObject(id: string, payload: UpdateObjectPayload): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function updateObjectLifecycle(
  id: string,
  action: 'ARCHIVE' | 'TRASH' | 'RESTORE',
): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${id}/lifecycle`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
  });
}

export async function convertObjectType(id: string, targetType: ObjectType): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${id}/convert-type`, {
    method: 'PATCH',
    body: JSON.stringify({ targetType }),
  });
}

export async function deleteObject(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/objects/${id}`, {
    method: 'DELETE',
  });
}

export async function emptyTrash(): Promise<{ message: string; count: number }> {
  return apiRequest<{ message: string; count: number }>('/objects/trash/empty', {
    method: 'DELETE',
  });
}

export async function attachObjectToSpace(objectId: string, spaceId: string): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${objectId}/spaces/${spaceId}`, {
    method: 'POST',
  });
}

export async function removeObjectFromSpace(
  objectId: string,
  spaceId: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/objects/${objectId}/spaces/${spaceId}`, {
    method: 'DELETE',
  });
}
