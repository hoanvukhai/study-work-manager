import { apiRequest } from './api';
import type { StepItem } from './steps';

/** DECK: bộ thẻ ôn của khu Học tập (QD-66). */
export type ObjectType = 'TASK' | 'NOTE' | 'EVENT' | 'DECK';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
/** Lưu trữ từng mục đã bỏ 22/11 (chỉ còn Lưu trữ cả Không gian). */
export type ObjectLifecycle = 'ACTIVE' | 'TRASH';
/** Mục và Không gian nằm trong Thùng rác ngần này ngày thì tự xoá hẳn (QD-36, khớp backend). */
export const TRASH_KEEP_DAYS = 30;

/** Số ngày còn lại trước khi Thùng rác tự xoá hẳn (ít nhất 0). */
export function trashDaysLeft(deletedAt: string | null | undefined, now = Date.now()): number {
  if (!deletedAt) return TRASH_KEEP_DAYS;
  const passed = (now - new Date(deletedAt).getTime()) / (24 * 3600 * 1000);
  return Math.max(0, Math.ceil(TRASH_KEEP_DAYS - passed));
}
/** Phân loại thêm của Việc: MILESTONE (Mốc). */
export type ObjectKind = 'MILESTONE';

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
  /** Nội dung ghi chú (chỉ loại NOTE; loại khác luôn null, QD-76). */
  body: string | null;
  /** Các bước của việc (Việc thường; loại khác và Mốc luôn rỗng, QD-76). */
  steps: StepItem[];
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
  /** Lần dự kiến sinh từ sự kiện lặp (TG-1, không lưu CSDL); `seriesId` là id lần thật đầu chuỗi. */
  virtual?: boolean;
  seriesId?: string;
  /** Thứ tự trong cột Kanban (null = chưa được kéo thả). */
  boardRank?: number | null;
  /** Lúc đánh dấu xong (việc). */
  completedAt?: string | null;
  /** Cột tự đặt (QD-49); null = cột đầu tiên của nhóm `status` trong Không gian của việc. */
  columnId?: string | null;
  /** Chỉ có trong phản hồi khi sửa: các việc phía sau có thể bị trễ do dời hạn. */
  kind?: ObjectKind | null;
  metadata: any;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  spaceObjects?: SpaceObjectRelation[];
  /** Mốc chứa việc này (chỉ có ở danh sách GET /objects, 24/11). */
  milestone?: { id: string; title: string } | null;
}

export interface CreateObjectPayload {
  type: ObjectType;
  title: string;
  body?: string;
  steps?: StepItem[];
  status?: TaskStatus;
  /** Cột tự đặt (QD-49), phải thuộc Không gian của việc; trạng thái theo nhóm của cột. */
  columnId?: string;
  priority?: Priority;
  dueDate?: string;
  startAt?: string;
  endAt?: string;
  url?: string;
  spaceId?: string;
  kind?: ObjectKind;
  estimatedMinutes?: number;
  recurrence?: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; interval: number; until?: string | null } | null;
  metadata?: any;
}

export interface UpdateObjectPayload {
  title?: string;
  body?: string | null;
  steps?: StepItem[];
  status?: TaskStatus | null;
  /** Cột tự đặt (QD-49); null = về cột đầu của nhóm. */
  columnId?: string | null;
  priority?: Priority | null;
  dueDate?: string | null;
  startAt?: string | null;
  endAt?: string | null;
  url?: string | null;
  estimatedMinutes?: number | null;
  recurrence?: { freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; interval: number; until?: string | null } | null;
  metadata?: any;
  kind?: ObjectKind | null;
}

export interface QueryObjectsParams {
  spaceId?: string;
  type?: ObjectType;
  status?: TaskStatus;
  priority?: Priority;
  lifecycle?: ObjectLifecycle;
  search?: string;
  unassigned?: boolean;
  kind?: ObjectKind;
  /** Bỏ Mốc (danh sách Việc thông thường). */
  plain?: boolean;
  /** Chỉ những mục tạo từ ghi chú (cách xem "Từ việc học"). */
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
  if (params?.kind) query.set('kind', params.kind);
  if (params?.plain) query.set('plain', 'true');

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

/** Việc lặp: bỏ qua lần này (thành Đã huỷ), máy chủ sinh lần sau theo lịch cũ. */
export function skipOccurrence(id: string) {
  return apiRequest<{ id: string; nextOccurrenceId: string | null; nextDueDate: string | null }>(`/objects/${id}/skip`, { method: 'POST' });
}

export async function updateObjectLifecycle(
  id: string,
  action: 'TRASH' | 'RESTORE',
): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${id}/lifecycle`, {
    method: 'PATCH',
    body: JSON.stringify({ action }),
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

/** Tạo bản sao (QD-47) ở Không gian `spaceId`, bỏ trống là Không gian hiện tại. Bản sao là mục riêng. */
export async function copyObject(id: string, spaceId?: string): Promise<AppObject> {
  return apiRequest<AppObject>(`/objects/${id}/copy`, {
    method: 'POST',
    body: JSON.stringify(spaceId ? { spaceId } : {}),
  });
}

/** Đặt hoặc gỡ (null) mốc của một việc trong một lần gọi (24/11). */
export async function setTaskMilestone(id: string, milestoneId: string | null): Promise<{ id: string; milestone: { id: string; title: string } | null }> {
  return apiRequest(`/objects/${id}/milestone`, { method: 'PUT', body: JSON.stringify({ milestoneId }) });
}

/** Chuyển mục sang Không gian khác. Việc rời Mốc cũ (`leftMilestoneId`); Mốc kéo theo việc của nó (QD-46). */
export async function attachObjectToSpace(objectId: string, spaceId: string): Promise<AppObject & { leftMilestoneId?: string | null; movedCount?: number }> {
  return apiRequest<AppObject & { leftMilestoneId?: string | null; movedCount?: number }>(`/objects/${objectId}/spaces/${spaceId}`, {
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
